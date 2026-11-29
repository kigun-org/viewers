import {readImage, setPipelinesBaseUrl} from '@itk-wasm/image-io'
import {convertItkToVtkImage} from '@kitware/vtk.js/Common/DataModel/ITKHelper.js'
import {isTiffVolume, normalizeVolumeRange} from './displayRange'
import type {LoadedVolume, VolumeParams, VolumeResource} from './types'

setPipelinesBaseUrl(import.meta.env.BASE_URL + 'pipelines')

export async function readVolume(resource: VolumeResource, bytes: ArrayBuffer): Promise<LoadedVolume> {
    const tiff = isTiffVolume(resource.url)
    const {webWorker, image} = await readImage(new File([bytes], tiff ? 'in.tiff' : 'in.nrrd'))
    webWorker.terminate()
    const source = convertItkToVtkImage(image)
    if (!source) throw new Error('Could not convert volume image.')

    const defaults: VolumeParams = tiff ? {
        window: 255, level: 127.5, shading: false,
        color_transfer: [],
        piecewise: [[25, 0], [100, 0.01], [255, 0.3]],
    } : {
        window: 4000, level: 1000, shading: true,
        color_transfer: [[363, 0.83, 0.55, 0.6], [820, 1, 0.91, 0.75], [3450, 1, 1, 1]],
        piecewise: [[363, 0], [1020, 0.72], [3450, 0.71]],
        ambient: 0.1, diffuse: 0.9, specular: 0.2, specular_power: 10,
    }
    const params = {...defaults, ...resource.params}
    if (params.normalize_range) {
        Object.assign(params, normalizeVolumeRange(params, source.getPointData().getScalars().getRange()))
    }
    return {source, params}
}
