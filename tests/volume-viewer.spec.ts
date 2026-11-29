import {expect, test, type Page} from '@playwright/test'

test.beforeEach(async ({page}) => {
    page.on('pageerror', error => { throw error })
})

async function captureScreenshot(page: Page) {
    await page.getByRole('button', {name: 'Save screenshot'}).click()
    const image = page.getByAltText('Captured screenshot')
    await expect(image).toHaveAttribute('data-type', 'image/png')
    await expect.poll(() => image.evaluate(el => (el as HTMLImageElement).naturalWidth)).toBeGreaterThan(0)
}

test('a model loads directly into a single 3D view', async ({page}) => {
    await page.goto('/tests/fixtures/volume.html?scene=model')
    await expect(page.getByRole('button', {name: 'Reset camera'})).toBeVisible()
    await expect(page.locator('main canvas:visible')).toHaveCount(1)
    await captureScreenshot(page)
    await page.getByRole('button', {name: 'Unmount'}).click()
    await expect(page.locator('main canvas')).toHaveCount(0)
})

test('a volume with a mesh loads on click and captures all four views', async ({page}) => {
    let downloads = 0
    page.on('request', request => {
        if (/\/(cube\.nrrd|triangle\.stl)$/.test(request.url())) downloads++
    })
    await page.goto('/tests/fixtures/volume.html')
    const load = page.getByRole('button', {name: 'Click to load data'})
    await expect(load).toBeVisible()
    expect(downloads).toBe(0)
    await load.click()
    await expect(page.getByRole('button', {name: 'Reset W/L'})).toBeVisible({timeout: 20_000})
    for (const label of ['Axial', 'Coronal', 'Sagittal', '3D']) {
        await expect(page.getByText(label, {exact: true})).toBeVisible()
    }
    await page.getByRole('checkbox', {name: 'Model 1'}).uncheck()
    await page.getByRole('checkbox', {name: 'Cross-section'}).check()
    await captureScreenshot(page)
    await page.getByRole('button', {name: 'Unmount'}).click()
    await expect(page.locator('main canvas')).toHaveCount(0)
})

test('a second volume produces the existing loader error', async ({page}) => {
    await page.goto('/tests/fixtures/volume.html?scene=duplicate')
    await page.getByRole('button', {name: 'Click to load data'}).click()
    await expect(page.getByText('Multiple volumes are not supported.', {exact: false})).toBeVisible()
})

test('all three slice planes display the RGB channels of the center voxel', async ({page}) => {
    await page.goto('/tests/fixtures/volume.html?scene=rgb')
    await page.getByRole('button', {name: 'Click to load data'}).click()
    await captureScreenshot(page)
    const colors = await page.getByAltText('Captured screenshot').evaluate(el => {
        const image = el as HTMLImageElement
        const canvas = document.createElement('canvas')
        canvas.width = image.naturalWidth
        canvas.height = image.naturalHeight
        const ctx = canvas.getContext('2d')!
        ctx.drawImage(image, 0, 0)
        // The screenshot contains axial and 3D above coronal and sagittal.
        return [[0.25, 0.25], [0.25, 0.75], [0.75, 0.75]].map(([x, y]) =>
            Array.from(ctx.getImageData(x * canvas.width, y * canvas.height, 1, 1).data.slice(0, 3)))
    })
    for (const color of colors) expect(color).toEqual([32, 128, 212])
})
