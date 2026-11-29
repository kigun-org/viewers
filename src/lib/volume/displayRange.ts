import type {VolumeParams} from './types'

export type Range = [number, number]

export function normalizeVolumeRange(params: Partial<VolumeParams>, [minimum, maximum]: Range): Partial<VolumeParams> {
    if (!params.normalize_range) return params
    const span = maximum - minimum
    const displaySpan = span || 1
    const mapValue = (value: number) => minimum + value * displaySpan / 255
    const normalized = {...params, window: displaySpan, level: minimum + span / 2, normalize_range: false}
    if (params.color_transfer) normalized.color_transfer = params.color_transfer.map(([x, r, g, b]) => [mapValue(x), r, g, b])
    if (params.piecewise) normalized.piecewise = params.piecewise.map(([x, opacity]) => [mapValue(x), opacity])
    return normalized
}

export function isTiffVolume(url: string) {
    return /\.tiff?$/i.test(url.split(/[?#]/, 1)[0])
}

// Sample each face on a bounded grid, independent of volume resolution.
export function boundaryVoxels([width, height, depth = 1]: number[]): number[] {
    const indices: number[] = []
    function face(start: number, a: number, b: number, strideA: number, strideB: number) {
        const cols = Math.min(a, 32), rows = Math.min(b, 32)
        for (let j = 0; j < rows; j++) {
            const y = Math.floor((j + 0.5) * b / rows)
            for (let i = 0; i < cols; i++) {
                const x = Math.floor((i + 0.5) * a / cols)
                indices.push(start + x * strideA + y * strideB)
            }
        }
    }
    const plane = width * height
    for (const z of [0, depth - 1]) face(z * plane, width, height, 1, width)
    for (const y of [0, height - 1]) face(y * width, width, depth, 1, plane)
    for (const x of [0, width - 1]) face(x, height, depth, width, plane)
    return indices
}

export function scalarDisplayRange(data: ArrayLike<number>, size: number[], components: number, padding?: Range): Range {
    const valid = (v: number) => Number.isFinite(v) && !(padding && v >= padding[0] && v <= padding[1])
    const count = data.length / components
    const samples = Math.min(65536, count)
    let values: number[] = []
    for (let i = 0; i < samples; i++) {
        const value = data[Math.floor((i + 0.5) * count / samples) * components]
        if (valid(value)) values.push(value)
    }
    values.sort((a, b) => a - b)
    if (!padding && values.length > 1) {
        const [w, h, d = 1] = size
        const min = values[0]
        const cornersMatch = [0, d - 1].every(z => [0, h - 1].every(y =>
            [0, w - 1].every(x => data[((z * h + y) * w + x) * components] === min)))
        if (cornersMatch) {
            const border = boundaryVoxels(size)
            if (border.filter(i => data[i * components] === min).length >= border.length * 2 / 3) {
                const tissue = values.filter(v => v !== min)
                if (tissue.length && tissue[0] !== tissue[tissue.length - 1]) values = tissue
            }
        }
    }
    if (values.length) {
        const last = values.length - 1
        const low = values[Math.floor(last * 0.01)], high = values[Math.ceil(last * 0.99)]
        if (high > low) return [low, high]
    }
    // A sparse object can be smaller than one percentile or fall between samples.
    return finiteRange(data, components, padding)
}

export function finiteRange(data: ArrayLike<number>, components: number, padding?: Range): Range {
    let low = Infinity, high = -Infinity
    for (let i = 0; i < data.length; i += components) {
        const value = data[i]
        if (Number.isFinite(value) && !(padding && value >= padding[0] && value <= padding[1])) {
            low = Math.min(low, value)
            high = Math.max(high, value)
        }
    }
    return low <= high ? [low, high] : [0, 0]
}
