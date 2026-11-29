import type {Image} from 'itk-wasm'
import type {TypedArray} from '@kitware/vtk.js/types'
import {boundaryVoxels, finiteRange, normalizeVolumeRange, scalarDisplayRange, type Range} from './displayRange'
import type {VolumeParams} from './types'

export const boneProfile: VolumeParams = {
    window: 4000, level: 1000, shading: true,
    color_transfer: [[363, 0.83, 0.55, 0.6], [820, 1, 0.91, 0.75], [3450, 1, 1, 1]],
    piecewise: [[363, 0], [1020, 0.72], [3450, 0.71]],
    ambient: 0.1, diffuse: 0.9, specular: 0.2, specular_power: 10,
}

function numbers(metadata: Image['metadata'], tag: string): number[] {
    const value = metadata.get(tag)
    if (value == null) return []
    return (Array.isArray(value) ? value : String(value).split('\\')).map(v =>
        String(v).trim() === '' ? NaN : Number(v))
}

function sourceWindow(metadata: Image['metadata']): Partial<VolumeParams> {
    const widths = numbers(metadata, '0028|1051')
    const centers = numbers(metadata, '0028|1050')
    const i = widths.findIndex((w, i) => Number.isFinite(w) && w > 0 && Number.isFinite(centers[i]))
    return i < 0 ? {} : {window: widths[i], level: centers[i]}
}

function sourcePadding(metadata: Image['metadata']): Range | undefined {
    const [padding] = numbers(metadata, '0028|0120')
    if (!Number.isFinite(padding)) return
    // DICOM padding is in stored units. ITK has already rescaled the voxels.
    const [limit = padding] = numbers(metadata, '0028|0121')
    const [slope = 1] = numbers(metadata, '0028|1053')
    const [intercept = 0] = numbers(metadata, '0028|1052')
    const a = padding * slope + intercept, b = limit * slope + intercept
    if (Number.isFinite(a) && Number.isFinite(b)) return [Math.min(a, b), Math.max(a, b)]
}

function scalarProfile(image: Image, data: ArrayLike<number>): VolumeParams {
    const [low, high] = scalarDisplayRange(data, image.size, image.imageType.components, sourcePadding(image.metadata))
    const window = high - low || 1
    const mapPosition = (x: number) => low + (x + 1000) * window / boneProfile.window
    return {
        ...boneProfile,
        window, level: (low + high) / 2, ...sourceWindow(image.metadata),
        color_transfer: boneProfile.color_transfer.map(([x, r, g, b]) => [mapPosition(x), r, g, b]),
        piecewise: boneProfile.piecewise.map(([x, opacity]) => [mapPosition(x), opacity]),
    }
}

export function colorChannelMax(data: TypedArray): number {
    if (data instanceof Float32Array || data instanceof Float64Array) return 1
    const signed = data instanceof Int8Array || data instanceof Int16Array || data instanceof Int32Array
    return 2 ** (data.BYTES_PER_ELEMENT * 8 - Number(signed)) - 1
}

function colorProfile(image: Image, data: TypedArray, savedOpacity?: VolumeParams['piecewise']): VolumeParams {
    const {components} = image.imageType
    const max = colorChannelMax(data)
    let piecewise = savedOpacity
    if (!piecewise && components === 3) {
        let dark = 0, light = 0
        for (const index of boundaryVoxels(image.size)) {
            const i = index * components
            if (Math.max(data[i], data[i + 1], data[i + 2]) <= max * 15 / 255) dark++
            if (Math.min(data[i], data[i + 1], data[i + 2]) >= max * 240 / 255) light++
        }
        // vtk.js uses RGB vector magnitude for opacity, so white can exceed max.
        piecewise = light > dark ? [[353 * max / 255, 0.1], [355 * max / 255, 0]] :
            [[25 * max / 255, 0], [100 * max / 255, 0.01], [max, 0.3]]
    }
    return {
        rgb: true, shading: false, window: max, level: max / 2,
        color_transfer: [],
        piecewise: piecewise ?? [[0, 0], [max, 1]], // RGBA and gray+alpha
    }
}

export function volumeParams(image: Image, saved?: Partial<VolumeParams> | null): VolumeParams {
    const data = image.data
    if (!data) throw new Error('Missing volume pixels.')
    if (data instanceof BigInt64Array || data instanceof BigUint64Array) throw new Error('64-bit integer volumes are unsupported.')
    const rgb = saved?.rgb ?? (image.imageType.pixelType === 'RGB' || image.imageType.pixelType === 'RGBA')
    const defaults = rgb ? colorProfile(image, data, saved?.piecewise) : scalarProfile(image, data)
    if (!saved?.normalize_range) return {...defaults, ...saved}
    // Legacy 16-bit TIFF settings express their curves on a 0–255 scale.
    return {...defaults, ...normalizeVolumeRange(saved, finiteRange(data, image.imageType.components))}
}
