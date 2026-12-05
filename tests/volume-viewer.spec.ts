import {expect, test, type Page} from '@playwright/test'

test.beforeEach(async ({page}) => {
    page.on('pageerror', error => { throw error })
})

async function captureScreenshot(page: Page) {
    await page.getByRole('button', {name: 'Save screenshot'}).click()
    const image = page.getByAltText('Captured screenshot')
    await expect(image).toHaveAttribute('data-type', 'image/png')
    return image.evaluate(async (el: HTMLImageElement) => {
        await el.decode()
        return {width: el.naturalWidth, height: el.naturalHeight}
    })
}

test('a model waits for Load data and opens a single 3D view', async ({page}) => {
    let downloads = 0
    page.on('request', request => {
        if (request.url().endsWith('/triangle.stl')) downloads++
    })
    await page.goto('/tests/fixtures/volume.html?scene=model')
    const load = page.getByRole('button', {name: 'Load data'})
    await expect(load).toBeVisible()
    expect(downloads).toBe(0)
    await load.click()
    await expect(page.getByRole('button', {name: 'Reset camera'})).toBeVisible()
    await expect(page.locator('main canvas:visible')).toHaveCount(1)
    await expect(page.getByRole('button', {name: 'Maximize'})).toHaveCount(0)
    await expect(page.getByRole('button', {name: 'Annotations'})).toHaveCount(0)
    await page.getByRole('button', {name: 'Objects'}).click()
    await expect(page.getByRole('checkbox', {name: 'Model 1'})).toBeChecked()
    expect((await captureScreenshot(page)).width).toBeGreaterThan(0)
    await page.getByRole('button', {name: 'Unmount'}).click()
    await expect(page.locator('main canvas')).toHaveCount(0)
})

test('a mixed scene autoloads and keeps its VTK views mounted across layout changes', async ({page}) => {
    await page.goto('/tests/fixtures/volume.html?autoload')
    await expect(page.getByRole('button', {name: 'Reset window/level'})).toBeVisible({timeout: 20_000})
    await expect(page.locator('main canvas:visible')).toHaveCount(4)
    const axial = page.getByRole('region', {name: 'Axial', exact: true})
    const canvas = await axial.locator('canvas').elementHandle()
    await axial.getByRole('button', {name: 'Maximize'}).press('Enter')
    await expect(page.locator('main canvas:visible')).toHaveCount(1)
    await expect(page.locator('summary[aria-label="View: Axial"]')).toBeVisible()
    await page.getByRole('button', {name: 'Restore'}).click()
    await expect(page.locator('main canvas:visible')).toHaveCount(4)
    expect(await canvas?.evaluate(el => el.isConnected)).toBe(true)
    await page.getByRole('button', {name: 'Objects'}).click()
    await page.getByRole('checkbox', {name: 'Model 1'}).uncheck()
    await page.getByRole('checkbox', {name: 'Cross-section'}).check()
    expect((await captureScreenshot(page)).width).toBeGreaterThan(0)
    await page.getByRole('button', {name: 'Unmount'}).click()
    await expect(page.locator('main canvas')).toHaveCount(0)
})

test('the model color borders only its child controls and follows opacity', async ({page}) => {
    await page.goto('/tests/fixtures/volume.html?scene=model&autoload')
    await page.getByRole('button', {name: 'Objects'}).click()
    const panel = page.getByRole('group', {name: 'Objects', exact: true})
    const properties = panel.locator('.model-properties')
    const title = panel.getByText('Model 1', {exact: true})
    const border = () => properties.evaluate(el => {
        const css = getComputedStyle(el, '::before')
        return {color: css.backgroundColor, left: css.left, width: parseFloat(css.width), opacity: css.opacity,
            fullHeight: Math.abs(parseFloat(css.height) - el.getBoundingClientRect().height) < 1}
    })
    expect(await border()).toMatchObject({color: 'rgb(204, 204, 255)', left: '0px', fullHeight: true})
    expect((await border()).width).toBeGreaterThan(0)
    const heading = (await title.boundingBox())!
    expect((await properties.boundingBox())!.y).toBeGreaterThanOrEqual(heading.y + heading.height)
    expect((await panel.getByText('Opacity', {exact: true}).boundingBox())!.x).toBeGreaterThan(heading.x)
    await panel.getByRole('slider', {name: 'Opacity'}).press('ArrowLeft')
    await expect.poll(async () => (await border()).opacity).toBe('0.95')
    await panel.getByRole('checkbox', {name: 'Model 1'}).uncheck()
    await expect(properties).toHaveCount(0)
    await expect(title).toBeVisible()
})

test('a narrow layout captures the 3D pane above the selected slice', async ({page}) => {
    await page.setViewportSize({width: 900, height: 850})
    await page.goto('/tests/fixtures/volume.html?autoload')
    await expect(page.locator('main canvas:visible')).toHaveCount(2)
    await page.getByRole('combobox', {name: 'Slice view'}).selectOption('Sagittal')
    const sagittal = page.getByRole('region', {name: 'Sagittal', exact: true})
    await expect(sagittal.getByRole('slider', {name: 'Sagittal slice'})).toBeVisible()
    const canvases = page.locator('main canvas:visible')
    const {width, height} = await captureScreenshot(page)
    const source = await canvases.evaluateAll((elements: HTMLCanvasElement[]) =>
        ({width: Math.max(...elements.map(canvas => canvas.width)), height: elements.reduce((sum, canvas) => sum + canvas.height, 0)}))
    expect({width, height}).toEqual(source)
})

test('a scene can start maximized and capture only its visible 3D view', async ({page}) => {
    await page.goto('/tests/fixtures/volume.html?autoload&maximized')
    const canvas = page.locator('main canvas:visible')
    await expect(canvas).toHaveCount(1)
    await expect(page.locator('summary[aria-label="View: 3D"]')).toBeVisible()
    const size = await captureScreenshot(page)
    expect(size).toEqual(await canvas.evaluate((el: HTMLCanvasElement) => ({width: el.width, height: el.height})))
})

test('invalid resource lists fail before any download', async ({page}) => {
    await page.route('**/cube.nrrd', () => { throw new Error('Invalid configuration attempted a download') })
    await page.goto('/tests/fixtures/volume.html?scene=duplicate&autoload')
    await expect(page.getByRole('heading', {name: 'Unable to initialize viewer'})).toBeVisible()
    await expect(page.getByText('Multiple volumes are not supported.', {exact: true})).toBeVisible()
    await page.goto('/tests/fixtures/volume.html?scene=empty')
    await expect(page.getByText('No files were provided.', {exact: true})).toBeVisible()
})

test('replacing a pending scene discards its download and shows the replacement', async ({page}) => {
    let release!: () => void
    const held = new Promise<void>(resolve => { release = resolve })
    await page.route('**/cube.nrrd', async route => {
        await held
        await route.fulfill({status: 503}).catch(() => {})
    })
    await page.goto('/tests/fixtures/volume.html?autoload')
    await expect(page.getByRole('heading', {name: 'Downloading', exact: true})).toBeVisible()
    await page.getByRole('button', {name: 'Replace scene'}).click()
    await expect(page.locator('main canvas:visible')).toHaveCount(1)
    release()
    await expect(page.getByRole('button', {name: 'Reset camera'})).toBeVisible()
})

test('Volume reports streamed file bytes before rendering the model', async ({page}) => {
    await page.addInitScript(() => {
        const original = window.fetch
        window.fetch = async (...args) => {
            const response = await original(...args)
            if (!response.url.endsWith('/triangle.stl')) return response
            const bytes = new Uint8Array(await response.arrayBuffer())
            return new Response(new ReadableStream({
                start(controller) {
                    controller.enqueue(bytes.subarray(0, 32))
                    window.addEventListener('finish-model', () => {
                        controller.enqueue(bytes.subarray(32))
                        controller.close()
                    }, {once: true})
                },
            }), {headers: {'Content-Length': String(bytes.length)}})
        }
    })
    await page.goto('/tests/fixtures/volume.html?scene=model&autoload')
    const meter = page.getByRole('progressbar', {name: 'triangle.stl', exact: true})
    await expect(meter).toHaveAttribute('aria-valuetext', /^\d+%, 32\/\d+ B$/)
    await page.evaluate(() => window.dispatchEvent(new Event('finish-model')))
    await expect(page.getByRole('button', {name: 'Reset camera'})).toBeVisible()
})

test('all three slice planes display the RGB channels of the center voxel', async ({page}) => {
    await page.goto('/tests/fixtures/volume.html?scene=rgb')
    await page.getByRole('button', {name: 'Load data'}).click()
    await captureScreenshot(page)
    const colors = await page.getByAltText('Captured screenshot').evaluate(el => {
        const image = el as HTMLImageElement
        const canvas = document.createElement('canvas')
        canvas.width = image.naturalWidth
        canvas.height = image.naturalHeight
        const ctx = canvas.getContext('2d')!
        ctx.drawImage(image, 0, 0)
        // The screenshot contains 3D and axial above coronal and sagittal.
        return [[0.75, 0.25], [0.25, 0.75], [0.75, 0.75]].map(([x, y]) =>
            Array.from(ctx.getImageData(x * canvas.width, y * canvas.height, 1, 1).data.slice(0, 3)))
    })
    for (const color of colors) expect(color).toEqual([32, 128, 212])
})
