interface SlideResource {
    type: "WHOLE_SLIDE",
    url: string,
    params: {
        mpp: number,
        annotations?: any[]
    }
}