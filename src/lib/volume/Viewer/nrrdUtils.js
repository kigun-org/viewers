import {setPipelinesBaseUrl, readImage, writeImage} from "@itk-wasm/image-io";

setPipelinesBaseUrl(import.meta.env.BASE_URL + "pipelines")

function convertNRRDtoItk(arrayBuffer, progressCallback) {
    progressCallback(new ProgressEvent('progress', {
        lengthComputable: false,
        loaded: 0,
        total: 0
    }))

    const inputFile = new File([arrayBuffer], "in.nrrd")
    return readImage(inputFile)
        .then(function ({webWorker: webWorker, image: itkImage}) {
            webWorker.terminate()

            progressCallback(new ProgressEvent('progress', {
                lengthComputable: true,
                loaded: 100,
                total: 100
            }))

            return itkImage
        })
}

export {convertNRRDtoItk}