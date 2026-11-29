import {readImage, setPipelinesBaseUrl} from '@itk-wasm/image-io'
import {convertItkToVtkImage} from '@kitware/vtk.js/Common/DataModel/ITKHelper.js'
import {isTiffVolume} from './displayRange'
import {volumeParams} from './renderProfile'
import type {LoadedVolume, VolumeResource} from './types'

setPipelinesBaseUrl(import.meta.env.BASE_URL + 'pipelines')

export async function readVolume(resource: VolumeResource, bytes: ArrayBuffer): Promise<LoadedVolume> {
    const tiff = isTiffVolume(resource.url)
    const {webWorker, image} = await readImage({path: tiff ? 'in.tiff' : 'in.nrrd', data: new Uint8Array(bytes)})
    webWorker.terminate()
    const source = convertItkToVtkImage(image)
    if (!source) throw new Error('Could not convert volume image.')

    return {source, params: volumeParams(image, resource.params)}
}
