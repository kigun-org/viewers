import {setPipelinesBaseUrl, writeImage} from '@itk-wasm/image-io'
import type {Image} from 'itk-wasm'
import {withWorker} from './dicomUtils'

setPipelinesBaseUrl(import.meta.env.BASE_URL + 'pipelines')

export function convertItkToNRRD(image: Image): Promise<ArrayBuffer> {
    return withWorker(async worker => {
        const {serializedImage: {data}} = await writeImage(image, 'out.nrrd', {
            webWorker: worker, useCompression: true, componentType: 'int16',
        })
        if (data.buffer instanceof ArrayBuffer && data.byteOffset === 0 && data.byteLength === data.buffer.byteLength) {
            return data.buffer
        }
        return data.slice().buffer
    })
}
