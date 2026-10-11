import {expect, test} from '@playwright/test';
import {isTiffVolume, normalizeVolumeRange} from '../src/lib/volume/displayRange.js';

test('TIFF volume extensions select the TIFF reader', () => {
    for (const name of ['embryo.tif', 'sponge.tiff', 'stack.TIFF', 'stack.TIF']) {
        expect(isTiffVolume(name)).toBe(true);
    }
    expect(isTiffVolume('volume.nrrd')).toBe(false);
});

test('16-bit display defaults follow the scalar range', () => {
    const params = normalizeVolumeRange({
        normalize_range: true,
        color_transfer: [[0, 0, 0, 0], [255, 1, 1, 1]],
        piecewise: [[25, 0], [255, 0.3]],
    }, [1000, 61000]);
    expect(params.window).toBe(60000);
    expect(params.level).toBe(31000);
    expect(params.color_transfer?.[0][0]).toBe(1000);
    expect(params.color_transfer?.[1][0]).toBe(61000);
    expect(params.piecewise?.[1]).toEqual([61000, 0.3]);
    expect(params.normalize_range).toBe(false);
});

test('constant 16-bit volumes have a usable display window', () => {
    const params = normalizeVolumeRange({normalize_range: true}, [32768, 32768]);
    expect(params.window).toBe(1);
    expect(params.level).toBe(32768);
});

test('8-bit display defaults remain unchanged', () => {
    const params = {window: 255, level: 127.5};
    expect(normalizeVolumeRange(params, [0, 255])).toBe(params);
});
