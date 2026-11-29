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
