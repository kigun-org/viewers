/**
 * Scale the default transfer functions for a 16-bit grayscale volume.
 * @param {import('../types.ts').ResourceParams} params
 * @param {[number, number]} range
 * @returns {import('../types.ts').ResourceParams}
 */
export function normalizeVolumeRange(params, [minimum, maximum]) {
    if (!params.normalize_range) return params;
    const span = maximum - minimum;
    const displaySpan = span || 1;
    const mapValue = (/** @type {number} */ value) => minimum + value * displaySpan / 255;
    return {
        ...params,
        window: displaySpan,
        level: minimum + span / 2,
        color_transfer: params.color_transfer?.map(([position, ...color]) => [mapValue(position), ...color]),
        piecewise: params.piecewise?.map(([position, opacity]) => [mapValue(position), opacity]),
        normalize_range: false,
    };
}

/** @param {string} url */
export function isTiffVolume(url) {
    return /\.tiff?$/i.test(url);
}
