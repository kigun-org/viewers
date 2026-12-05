import {expect, test, type Locator} from '@playwright/test';
import {measureMetricScalebar} from '../src/lib/zoomable/metricScalebar';

test('metric graduations match the microscopy scale and switch units at their boundaries', () => {
    for (const [micronsPerPixel, zoom, label, width] of [
        [0.5, 1, '100 μm', 200],
        [0.5, 0.5, '200 μm', 200],
        [1.5, 1, '250 μm', 250 / 1.5],
        [0.0005, 1, '100 nm', 200],
        [1 / 150, 1, '1 μm', 150],
        [1000 / 150, 1, '1 mm', 150],
        [5000, 1, '1 m', 200],
        [5e6, 1, '1 km', 200],
    ] as const) {
        const bar = measureMetricScalebar(micronsPerPixel / zoom);
        expect(bar.label).toBe(label);
        expect(bar.width).toBeCloseTo(width);
    }
});

test.use({viewport: {width: 800, height: 700}});

async function expectPixels(locator: Locator, property: string, expected: number) {
    await expect.poll(async () => Math.abs(await locator.evaluate((el, css) =>
        parseFloat(getComputedStyle(el).getPropertyValue(css)), property) - expected)).toBeLessThan(1);
}

test('the calibrated bar follows the visible image through pan, zoom, resize and remount', async ({page}) => {
    await page.goto('/tests/fixtures/scalebar.html?mpp=0.5');
    await expect(page.getByRole('button', {name: 'Zoom in'})).toBeEnabled();
    const bar = page.locator('.metric-scalebar');
    await expect(bar).toHaveText('200 μm');
    await expectPixels(bar, 'width', 200);
    await expect(bar).toHaveCSS('left', '5px');
    await expectPixels(bar, 'bottom', 105);
    await expect(bar).toHaveCSS('pointer-events', 'none');

    await page.mouse.move(400, 300);
    await page.mouse.down();
    await page.mouse.move(480, 340, {steps: 10});
    await expect.poll(() => bar.evaluate(el => parseFloat(getComputedStyle(el).left))).toBeCloseTo(85, 0);
    await expect.poll(() => bar.evaluate(el => parseFloat(getComputedStyle(el).bottom))).toBeCloseTo(65, 0);
    await page.mouse.up();

    await page.getByRole('button', {name: 'Reset camera'}).click();
    await expectPixels(bar, 'bottom', 105);
    await page.getByRole('button', {name: 'Zoom in'}).click();
    await expect(bar).toHaveText('100 μm');
    await expectPixels(bar, 'width', 200);
    await expect(bar).toHaveCSS('bottom', '5px');

    await page.getByRole('button', {name: 'Reset camera'}).click();
    await expectPixels(bar, 'bottom', 105);
    await page.setViewportSize({width: 640, height: 700});
    await expect(bar).toHaveText('200 μm');
    await expectPixels(bar, 'width', 160);
    await expectPixels(bar, 'bottom', 85);

    const oldContainer = await bar.evaluateHandle(el => el.parentElement!);
    await page.getByRole('button', {name: 'Unmount viewer'}).click();
    await expect(bar).toHaveCount(0);
    expect(await oldContainer.evaluate(el => el.querySelector('.metric-scalebar') === null)).toBe(true);
    await page.getByRole('button', {name: 'Mount viewer', exact: true}).click();
    await expect(bar).toHaveCount(1);
    await expect(bar).toHaveText('200 μm');
});

test('images open without a bar when calibration is absent or invalid', async ({page}) => {
    for (const query of ['', '?mpp=0', '?mpp=-1', '?mpp=Infinity', '?mpp=NaN']) {
        await page.goto('/tests/fixtures/scalebar.html' + query);
        await expect(page.getByRole('button', {name: 'Zoom in'})).toBeEnabled();
        await expect(page.locator('.metric-scalebar')).toHaveCount(0);
    }
});
