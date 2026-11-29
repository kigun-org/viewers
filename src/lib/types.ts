import type {ModelParams, VolumeParams} from './volume/types'
export type {VolumeProps} from './volume/types'

export enum ResourceType {
    MODEL = "MODEL",
    VOLUME = "VOLUME",
    MODEL_AR = "MODEL_AR",
    ZOOMABLE = "ZOOMABLE"
}

export type ResourceParams = Partial<ModelParams & VolumeParams> & {
    mpp?: number,
}

export type Resource = {
    type: ResourceType,
    url: string,
    poster?: string,
    params?: ResourceParams
}


export type SlideProps = {
    resource: Resource,
    screenshotCallback?: (image: Blob) => void,
    annotationCallback?: (annotations: {}[]) => Promise<{}[]>,
}

export type SlideComponentProps = {
    url: string,
    mpp?: number,
    annotations?: {}[],
    screenshotCallback?: (image: Blob) => void
    annotationCallback?: (annotations: {}[]) => Promise<{}[]>,
}


export type ModelProps = {
    resource: Resource,
    annotations?: {}[],
    baseURL?: string,
    screenshotCallback?: (image: Blob) => void,
    annotationCallback?: (annotations: {}[]) => Promise<{}[]>
}

export type ModelComponentProps = {
    modelURL: string,
    posterURL?: string,
    annotations?: {}[],
    baseURL: string,
    screenshotCallback?: (image: Blob) => void,
    annotationCallback?: (annotations: {}[]) => Promise<{}[]>
}