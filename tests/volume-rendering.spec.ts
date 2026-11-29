import {expect, test, type Page} from '@playwright/test'
import {gzipSync} from 'node:zlib'

const formats = {
    uint8: [Uint8Array, 255], int16: [Int16Array, 32767],
    uint16: [Uint16Array, 65535], float: [Float32Array, 1],
} as const

async function renderPhantom(page: Page, type: keyof typeof formats, channels: number) {
    const [ArrayType, high] = formats[type]
    const low = type === 'int16' && channels === 1 ? -18000 : 0
    const side = 31
    const data = new ArrayType(side ** 3 * channels)
    for (let i = 0; i < side ** 3; i++) {
        const x = i % side - 15, y = Math.floor(i / side) % side - 15, z = Math.floor(i / side ** 2) - 15
        const r2 = x * x + y * y + z * z
        const value = r2 < 36 ? .8 : r2 < 121 ? .45 : 0
        const alpha = value > 0 ? 1 : 0
        const color = channels < 3 ? [value, alpha] : [value * .25, value * .625, value, alpha]
        for (let c = 0; c < channels; c++) data[i * channels + c] = low + color[c] * (high - low)
    }
    const kind = ['', '', '2-vector ', 'RGB-color ', 'RGBA-color '][channels]
    const header = ['NRRD0005', 'type: ' + type, 'dimension: ' + (channels === 1 ? 3 : 4),
        'sizes: ' + (channels === 1 ? '' : channels + ' ') + '31 31 31', 'kinds: ' + kind + 'domain domain domain',
        'space: left-posterior-superior', 'space directions: ' + (channels === 1 ? '' : 'none ') + '(1,0,0) (0,1,0) (0,0,1)',
        'space origin: (0,0,0)', 'encoding: gzip', 'endian: little', '', ''].join('\n')
    await page.route('**/phantom.nrrd', route => route.fulfill({
        body: Buffer.concat([Buffer.from(header), gzipSync(Buffer.from(data.buffer))]),
    }), {times: 1})
    await page.goto('/tests/fixtures/volume.html?scene=phantom&components=' + channels + '&low=' + low + '&high=' + high)
    await page.getByRole('button', {name: 'Click to load data'}).click()
    await page.getByRole('button', {name: 'Save screenshot'}).click()
    const img = page.getByAltText('Captured screenshot')
    await expect(img).toHaveAttribute('data-type', 'image/png')
    return img.evaluate(async el => {
        await el.decode()
        const canvas = document.createElement('canvas')
        canvas.width = el.naturalWidth
        canvas.height = el.naturalHeight
        const ctx = canvas.getContext('2d')!
        ctx.drawImage(el, 0, 0)
        // Downsample the 3D quadrant, including the background around the phantom.
        const values: number[] = []
        for (let j = 0; j < 25; j++) for (let i = 0; i < 25; i++) {
            const x = (.55 + i / 60) * canvas.width, y = (.05 + j / 60) * canvas.height
            values.push(...ctx.getImageData(x, y, 1, 1).data.slice(0, 3))
        }
        return values
    })
}

for (const channels of [1, 2, 3, 4]) {
    test('renders a ' + channels + '-channel NRRD across numeric formats', async ({page}) => {
        const reference = await renderPhantom(page, 'uint8', channels)
        expect(Math.max(...reference) - Math.min(...reference)).toBeGreaterThan(45)
        for (const type of ['int16', 'uint16', 'float'] as const) {
            const actual = await renderPhantom(page, type, channels)
            const difference = actual.reduce((sum, v, i) => sum + Math.abs(v - reference[i]), 0) / actual.length
            expect(difference, type + ' mean absolute foreground/background color difference').toBeLessThan(6)
        }
    })
}
