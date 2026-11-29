import {expect, test} from '@playwright/test'
import {Image, ImageType} from 'itk-wasm'
import {scalarDisplayRange} from '../src/lib/volume/displayRange'
import {volumeParams} from '../src/lib/volume/renderProfile'

test('scalar defaults fit the robust range, source window and saved overrides in order', () => {
    const image = new Image(new ImageType(3, 'float32', 'Scalar', 1))
    image.size = [20, 20, 20]
    image.data = Float32Array.from({length: 8000}, (_, i) => i % 201 - 100)
    image.data[0] = NaN
    image.data[5] = 50000
    const auto = volumeParams(image)
    expect(auto.window).toBeCloseTo(196, -1)
    expect(auto.level).toBeCloseTo(0, 0)
    const low = auto.level - auto.window / 2
    expect(auto.piecewise[0][0]).toBeCloseTo(low + 1363 * auto.window / 4000)
    image.metadata.set('0028|1051', '0\\600')
    image.metadata.set('0028|1050', '0\\80')
    const custom = volumeParams(image, {level: 12, color_transfer: [], shading: false})
    expect(custom).toMatchObject({window: 600, level: 12, color_transfer: [], shading: false, piecewise: auto.piecewise})
})

test('padding, constant values and sparse scalar data give usable ranges', () => {
    const size = [20, 20, 20]
    const data = new Int16Array(8000).fill(-4500)
    for (let z = 3; z < 17; z++) for (let y = 3; y < 17; y++) for (let x = 3; x < 17; x++) {
        data[(z * 20 + y) * 20 + x] = 100 + x
    }
    expect(scalarDisplayRange(data, size, 1)).toEqual([103, 116])
    expect(scalarDisplayRange(data, size, 1, [-4500, 110])).toEqual([111, 116])
    data.fill(7)
    expect(scalarDisplayRange(data, size, 1)).toEqual([7, 7])
    data[4000] = 321
    expect(scalarDisplayRange(data, size, 1)).toEqual([7, 321])
})

test('RGB defaults preserve the native channel range and remove the sampled border', () => {
    const image = new Image(new ImageType(3, 'uint16', 'RGB', 3))
    image.size = [4, 4, 4]
    image.data = new Uint16Array(4 ** 3 * 3)
    expect(volumeParams(image)).toMatchObject({rgb: true, window: 65535, shading: false,
        color_transfer: [], piecewise: [[6425, 0], [25700, .01], [65535, .3]]})
    image.data.fill(65535)
    expect(volumeParams(image).piecewise).toEqual([[353 * 257, .1], [355 * 257, 0]])
    expect(volumeParams(image, {piecewise: []}).piecewise).toEqual([])
})
