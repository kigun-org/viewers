import type {VolumeParams} from './types'

export function normalizeVolumeRange(params: Partial<VolumeParams>, [minimum, maximum]: [number, number]): Partial<VolumeParams> {
    if (!params.normalize_range) return params;
    const span = maximum - minimum;
    const displaySpan = span || 1;
    const mapValue = (value: number) => minimum + value * displaySpan / 255;
    return {
        ...params,
        window: displaySpan,
        level: minimum + span / 2,
        color_transfer: params.color_transfer?.map(([position, r, g, b]) => [mapValue(position), r, g, b]),
        piecewise: params.piecewise?.map(([position, opacity]) => [mapValue(position), opacity]),
        normalize_range: false,
    };
}

export function isTiffVolume(url: string) {
    return /\.tiff?$/i.test(url);
}
