export enum ResourceType {
    MODEL = "MODEL",
    VOLUME = "VOLUME",
    MODEL_AR = "MODEL_AR",
    ZOOMABLE = "ZOOMABLE"
}

export type ResourceParams = {
    // for VOLUME
    window?: number,
    level?: number,
    color_transfer?: number[][],
    piecewise?: number[][],
    shading?: boolean,
    ambient?: number,
    diffuse?: number,
    specular?: number,
    specular_power?: number,
    rgb?: boolean,
    normalize_range?: boolean,

    // for MODEL
    color?: number[],
    opacity?: number

    // for ZOOMABLE
    mpp?: number,
}

export type Resource = {
    type: ResourceType,
    url: string,
    poster?: string,
    params?: ResourceParams
}


export type VolumeProps = {
    /*
     * List of resources to load.
     * This viewer supports MODEL and VOLUME types.
     * */
    resources: Resource[],

    /*
     * Should an initial 'Click to load' screen be shown?
     * Will not start downloading until clicked on.
     *
     * By default enabled when volumes are present (since they can be huge).
     */
    clickToLoad?: boolean,

    /*
     * Should the 3D viewer part start maximized (hide the 2D slice viewers).
     *
     * By default this is enabled if no volumes are present.
     */
    startMaximized?: boolean,

    /*
     * Enable 'Take screenshot' function.
     * Expects a function which will receive an image blob.
     */
    screenshotCallback?: (image: Blob) => void,

    /*
     * If present, adds MEDIA_URL to all resource URLs.
     */
    mediaURL?: string
}

export type VolumeComponentProps = {
    /*
     * A list of resources to load; can be of type VOLUME or MODEL
     */
    models: Resource[],
    volume?: Resource,

    /*
     * Should four panels (3D + orthogonal views) be shown on start up? default is true if showing a volume
     */
    startMaximized?: boolean

    screenshotCallback?: (image: Blob) => void,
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