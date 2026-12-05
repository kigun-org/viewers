import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { PNG } from 'pngjs';

function selectExample(page: Page, name: string) {
    return page.getByRole('navigation', {name: 'Base examples'}).getByRole('button', {name, exact: true}).click();
}

test('each pane can fill the viewer and restore the original grid', async ({ page }) => {
    await page.goto('/');
    const viewer = page.locator('four-pane-viewer').first();
    await expect(viewer.getByRole('button', {name:'Reset camera'})).toBeVisible();
    const panes = viewer.getByRole('region');
    const names = ['3D', 'Axial', 'Coronal', 'Sagittal'];
    await expect(viewer.getByRole('heading')).toHaveText(names);

    const grid = await panes.evaluateAll(elements => elements.map(el => {
        const { x, y, width, height } = el.getBoundingClientRect();
        return { x, y, width, height };
    }));
    expect(grid[0].y).toBe(grid[1].y);
    expect(grid[2].y).toBe(grid[3].y);
    expect(grid[0].x).toBe(grid[2].x);
    expect(grid[1].x).toBe(grid[3].x);
    expect(grid[1].x).toBeGreaterThan(grid[0].x);
    expect(grid[2].y).toBeGreaterThan(grid[0].y);

    const viewports = await viewer.locator('.viewport').elementHandles();
    function textOffset(el: Element) {
        const range = document.createRange();
        range.selectNodeContents(el);
        const text = range.getBoundingClientRect();
        const header = el.closest('header')!.getBoundingClientRect();
        return [text.x - header.x, text.y - header.y];
    }
    for (const name of names) {
        const button = viewer.getByRole('region', {name, exact: true}).getByRole('button', {name: 'Maximize'});
        const offset = (await button.boundingBox())!.x - grid[names.indexOf(name)].x;
        const labelOffset = await viewer.getByRole('heading', {name, exact: true})
            .locator('.view-name-text').evaluate(textOffset);
        await button.click();
        const select = viewer.locator('summary');
        await expect(select).toHaveAccessibleName(`View: ${name}`);
        expect(await select.locator('.view-name-text').evaluate(textOffset)).toEqual(labelOffset);
        const restore = viewer.getByRole('button', {name: 'Restore'});
        expect((await restore.boundingBox())!.x - grid[0].x).toBeCloseTo(offset, 0);
        await expect(panes).toHaveCount(1);
        await expect(panes).toHaveAccessibleName(name);
        const expanded = await panes.boundingBox();
        expect(expanded!.width).toBeGreaterThan(grid[0].width * 1.9);
        expect(expanded!.height).toBeGreaterThan(grid[0].height * 1.9);
        await expect(select).toBeFocused();
        for (const viewport of viewports) {
            expect(await viewport.evaluate(el => el.isConnected)).toBe(true);
        }

        const next = names[(names.indexOf(name) + 1) % names.length];
        await page.keyboard.press('Enter');
        await viewer.getByRole('button', {name: next, exact: true}).click();
        await expect(select).toBeFocused();
        await expect(panes).toHaveAccessibleName(next);
        await page.keyboard.press('Tab');
        await page.keyboard.press('Enter');
        await expect(panes).toHaveCount(4);
        await expect(viewer.getByRole('region', {name: next, exact: true}).getByRole('button', {name: 'Maximize'})).toBeFocused();
    }
});

test('tablet layout stacks two panes and remembers the slice and desktop layout independently', async ({page}) => {
    await page.setViewportSize({width: 1024, height: 768});
    await page.goto('/');
    const viewer = page.locator('#volume');
    const regions = viewer.getByRole('region');
    const select = viewer.getByRole('combobox', {name: 'Slice view'});
    await expect(select).toHaveValue('Axial');
    await expect(select.locator('option')).toHaveText(['Axial', 'Coronal', 'Sagittal']);
    await expect(regions).toHaveCount(2);
    await expect(viewer.getByRole('button', {name: /Maximize|Restore/})).toHaveCount(0);

    const top = await viewer.getByRole('region', {name: '3D', exact: true}).boundingBox();
    const bottom = await viewer.getByRole('region', {name: 'Axial'}).boundingBox();
    expect(bottom!.x).toBe(top!.x);
    expect(bottom!.width).toBe(top!.width);
    expect(bottom!.height).toBeCloseTo(top!.height, 0);
    expect(bottom!.y).toBeGreaterThanOrEqual(top!.y + top!.height);
    expect((await select.boundingBox())!.y).toBeGreaterThanOrEqual(bottom!.y);

    const canvases = await viewer.locator('canvas').elementHandles();
    const objects = viewer.getByRole('button', {name: 'Objects'});
    await objects.click();
    const zoom = viewer.getByRole('slider', {name: 'Zoom'});
    await zoom.press('End');
    await objects.click();
    await select.focus();
    await select.press('c');
    await expect(select).toBeFocused();
    await expect(regions.last()).toHaveAccessibleName('Coronal');
    await select.selectOption('Sagittal');
    await expect(regions).toHaveCount(2);
    await expect(regions.first()).toHaveAccessibleName('3D');
    await expect(regions.last()).toHaveAccessibleName('Sagittal');

    await page.setViewportSize({width: 1025, height: 768});
    await expect(regions).toHaveCount(4);
    await viewer.getByRole('region', {name: 'Coronal', exact: true}).getByRole('button', {name: 'Maximize'}).click();
    await page.setViewportSize({width: 1024, height: 768});
    await expect(select).toHaveValue('Sagittal');
    await expect(regions).toHaveCount(2);
    await page.setViewportSize({width: 1025, height: 768});
    await expect(regions).toHaveCount(1);
    await expect(regions).toHaveAccessibleName('Coronal');
    await viewer.getByRole('button', {name: 'Restore'}).click();
    await expect(regions).toHaveCount(4);
    await objects.click();
    await expect(zoom).toHaveValue('2');
    expect(canvases).toHaveLength(4);
    for (const canvas of canvases) expect(await canvas.evaluate(el => el.isConnected)).toBe(true);
});

test.describe('phone layout', () => {
    test.use({hasTouch: true, viewport: {width: 375, height: 812}});

    test('wrapped touch controls overlay the 3D view and open panels below the last row', async ({page}) => {
        await page.setViewportSize({width: 812, height: 375});
        await page.goto('/');
        const volume = page.locator('#volume');
        const toolbar = volume.getByRole('group', {name: 'Viewer controls'});
        const header = volume.getByRole('region', {name: '3D', exact: true}).locator('header');
        await expect(header).toBeVisible();
        const local = (await header.boundingBox())!;
        const global = (await toolbar.boundingBox())!;
        expect(global.y).toBe(local.y);
        expect(global.height).toBeGreaterThan(local.height);
        const objects = toolbar.getByRole('button', {name: 'Objects'});
        await objects.tap();
        const panel = toolbar.getByRole('group', {name: 'Objects', exact: true});
        const bounds = (await panel.boundingBox())!;
        expect(bounds.y - global.y - global.height).toBeCloseTo(16);
        await objects.tap();
        await volume.getByRole('combobox', {name: 'Slice view'}).tap();
    });

    test('manual loading opens the stack and screenshots capture the selected slice below 3D', async ({page}) => {
        await page.goto('/');
        await selectExample(page, 'Volume with loading');
        const manual = page.locator('#volume-manual');
        const ratio = (el: Element) => {
            const {width, height} = el.getBoundingClientRect();
            return width / height;
        };
        expect(await manual.evaluate(ratio)).toBeCloseTo(4 / 3, 2);
        await manual.getByRole('button', {name: 'Load data'}).tap();
        const select = manual.getByRole('combobox', {name: 'Slice view'});
        await expect(select).toHaveValue('Axial');
        await expect.poll(() => manual.evaluate(ratio)).toBeCloseTo(4 / 6, 2);

        async function screenshot() {
            const pending = page.waitForEvent('download');
            await manual.getByRole('button', {name: 'Save screenshot'}).tap();
            const download = await pending;
            return PNG.sync.read(await readFile((await download.path())!));
        }

        const axial = await screenshot();
        await select.tap();
        await select.selectOption('Sagittal');
        await page.keyboard.press('Escape');
        await expect(manual.getByRole('region', {name: 'Sagittal'})).toBeVisible();
        const sagittal = await screenshot();
        const panes = (await manual.locator('.panes').boundingBox())!;
        expect(axial.width).toBe(Math.ceil(panes.width));
        expect(axial.height).toBe(Math.ceil(panes.height));
        expect([sagittal.width, sagittal.height]).toEqual([axial.width, axial.height]);
        const half = 4 * axial.width * Math.floor(axial.height / 2);
        expect(new Set(axial.data.subarray(0, half)).size).toBeGreaterThan(16);
        expect(axial.data.subarray(0, half).equals(sagittal.data.subarray(0, half))).toBe(true);
        expect(axial.data.subarray(half).equals(sagittal.data.subarray(half))).toBe(false);

        await selectExample(page, 'Image (tiled)');
        const single = page.locator('#image');
        await expect(single.locator('canvas:visible')).toHaveCount(1);
        expect(await single.evaluate(ratio)).toBeCloseTo(4 / 3, 2);
        await expect(single.getByRole('combobox')).toHaveCount(0);
    });
});

test('host and viewer styles are isolated in both directions', async ({ page }) => {
    await page.route('**/isolation.html', route => route.fulfill({
        contentType: 'text/html',
        body: '<!doctype html><button>Host button</button><four-pane-viewer></four-pane-viewer>',
    }));
    await page.goto('/isolation.html');
    const hostButton = page.getByRole('button', { name: 'Host button' });
    const style = (el: Element) => {
        const css = getComputedStyle(el);
        return [css.font, css.direction, css.color, css.backgroundColor, css.padding, css.border, css.width, css.height];
    };
    const before = await hostButton.evaluate(style);
    await page.evaluate(url => import(url).then(() => {}), '/src/lib/FourPaneViewer.ce.svelte');
    const viewer = page.locator('four-pane-viewer').first();
    await viewer.evaluate(el => Object.assign(el, {
        resources: [{type:'VOLUME', name:'Test volume', url:'/src/demo/previews/volume.png'}],
        autoload: true,
    }));
    const toggle = viewer.getByRole('region', {name: '3D', exact: true}).getByRole('button', {name: 'Maximize'});
    await expect(toggle).toBeVisible();
    await expect(toggle).toHaveCSS('align-items', 'center');
    await expect(toggle).toHaveCSS('width', '32px');
    await expect(toggle).toHaveCSS('font-family', '"Noto Sans", sans-serif');
    expect(await page.evaluate(async () =>
        (await document.fonts.load('600 16px "Noto Sans"', 'Axial')).length
    )).toBeGreaterThan(0);
    expect(await viewer.evaluate(el => el.shadowRoot?.mode)).toBe('open');
    expect(await hostButton.evaluate(style)).toEqual(before);

    const toggleStyle = await toggle.evaluate(style);
    const heading = viewer.getByRole('heading', { name: '3D' });
    const headingStyle = await heading.evaluate(style);
    await viewer.getByRole('button', { name: 'Objects' }).click();
    const panel = viewer.getByRole('group', { name: 'Objects' });
    await expect(panel).toHaveCSS('border-top-style', 'solid');
    const panelStyle = await panel.evaluate(style);
    await page.addStyleTag({ content: `
        html { font-size: 32px; direction: rtl; --color-base-content: red; --size-field: 2rem; }
        four-pane-viewer { --spacing: 20px; --font-sans: monospace; }
        * { font: italic 28px/3 monospace !important; color: red !important; }
        button, h2 { padding: 30px !important; border: 7px solid red !important; background: lime !important; }
    ` });
    expect(await hostButton.evaluate(style)).not.toEqual(before);
    expect(await toggle.evaluate(style)).toEqual(toggleStyle);
    expect(await heading.evaluate(style)).toEqual(headingStyle);
    expect(await panel.evaluate(style)).toEqual(panelStyle);
});

test('the stock light and dark themes follow the system preference', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'light' });
    await page.goto('/');
    await selectExample(page, 'Volume with loading');
    const viewer = page.getByRole('group', { name: 'Volume viewer with manual loading' });
    await expect(viewer.getByRole('button', {name: 'Load data'})).toHaveCSS('background-color', 'rgb(6, 111, 209)');
    await expect(viewer.locator('.load-panel')).toHaveClass(/bg-base-200/);
    const surface = () => viewer.evaluate(el => getComputedStyle(el).backgroundColor);
    await expect(viewer).toHaveCSS('color-scheme', 'light');
    const light = await surface();
    await page.emulateMedia({ colorScheme: 'dark' });
    await expect(viewer).toHaveCSS('color-scheme', 'dark');
    await expect(viewer.getByRole('button', {name: 'Load data'})).toHaveCSS('background-color', 'rgb(6, 111, 209)');
    expect(await surface()).not.toBe(light);
});

test('volume controls reset window/level independently of zoom and layout', async ({page}) => {
    await page.goto('/');
    const viewer = page.locator('#volume');
    const controls = viewer.getByRole('group', {name:'Viewer controls'});
    await expect(controls.locator('button[aria-label]')).toHaveCount(4);
    await expect(controls.getByRole('button', {name:'Display'})).toHaveCount(0);
    expect(await controls.getByRole('button').evaluateAll(buttons => buttons.map(button => button.getAttribute('aria-label')))).toEqual([
        'Reset window/level', 'Reset camera', 'Objects', 'Save screenshot',
    ]);
    await expect(controls.getByRole('button', {name:'Reset camera'}).locator('svg.lucide-focus')).toBeVisible();
    const annotations = controls.getByRole('button', {name:'Annotations'});
    await expect(annotations).toHaveCount(0);

    await viewer.getByRole('region', {name: 'Axial', exact: true}).getByRole('button', {name: 'Maximize'}).click();
    const slice = viewer.getByRole('region', {name:'Axial'}).locator('canvas');
    const pixels = () => slice.evaluate(canvas => (canvas as HTMLCanvasElement).toDataURL());
    const initial = await pixels();
    const display = controls.getByRole('button', {name:'Objects'});
    await display.click();
    await controls.getByRole('slider', {name:'Window'}).focus();
    await page.keyboard.press('Home');
    await controls.getByRole('slider', {name:'Zoom'}).focus();
    await page.keyboard.press('End');
    await expect.poll(pixels).not.toBe(initial);
    await controls.getByRole('button', {name:'Reset window/level'}).click();
    await expect.poll(pixels).toBe(initial);
    await expect(controls.getByRole('slider', {name:'Zoom'})).toHaveValue('2');
    await controls.getByRole('button', {name:'Reset camera'}).click();
    await expect(viewer.locator('summary')).toHaveAccessibleName('View: Axial');
    await expect(display).toHaveAttribute('aria-expanded', 'true');
    await display.click();
    await expect(controls.getByRole('group', {name: 'Objects'})).toBeHidden();
});

test('single-pane controls operate independently without a pane header', async ({ page }) => {
    await page.goto('/');
    await selectExample(page, 'Image (tiled)');
    const single = page.getByRole('group', { name: 'Zoomable viewer', exact: true });
    await expect(single.getByRole('button', {name:'Reset window/level'})).toHaveCount(0);
    await expect(single.getByRole('button', {name:'Reset camera'})).toBeVisible();
    await expect(single.getByRole('heading')).toHaveCount(0);
    await expect(single.getByRole('combobox')).toHaveCount(0);
    const controls = single.getByRole('group', {name:'Viewer controls'});
    const panels = controls.locator('.toolbar-panels');
    const annotationButton = panels.getByRole('button', {name:'Annotations'});
    await expect(panels.getByRole('button')).toHaveCount(1);
    await expect(annotationButton.locator('svg.lucide-map-pin')).toHaveCSS('width', '22px');
    const resetBox = (await controls.getByRole('button', {name:'Reset camera'}).boundingBox())!;
    const annotationBox = (await annotationButton.boundingBox())!;
    const screenshot = (await controls.getByRole('button', {name:'Save screenshot'}).boundingBox())!;
    expect(annotationBox.x - (resetBox.x + resetBox.width)).toBe(12);
    expect(screenshot.x - (annotationBox.x + annotationBox.width)).toBe(12);
    const sample = single.locator('.sample');
    const initial = await sample.boundingBox();
    await single.getByRole('button', { name: 'Zoom in' }).click();
    expect((await sample.boundingBox())!.width).toBeGreaterThan(initial!.width);
    await single.getByRole('button', { name: 'Reset camera' }).click();
    expect((await sample.boundingBox())!.width).toBe(initial!.width);
    const annotations = single.getByRole('button', { name: 'Annotations', exact: true });
    await annotations.click();
    await expect(single.getByRole('listitem')).toHaveText('Center');
    await single.getByRole('checkbox', {name:'Show annotations'}).uncheck();
    await expect(sample.getByText('Center')).toHaveCount(0);
    await page.keyboard.press('Escape');
    await sample.click({position: {x: 10, y: 10}});
    await expect(annotations).toHaveAttribute('aria-expanded', 'true');
    await expect(single.getByRole('listitem')).toBeVisible();
    await annotations.press('Space');
    await expect(annotations).toHaveAttribute('aria-expanded', 'false');
});

test('Objects and Annotations can stay open and close independently', async ({page}) => {
    await page.goto('/');
    const viewer = page.locator('#volume');
    await viewer.evaluate(el => Object.assign(el, {resources: [
        {type: 'VOLUME', name: 'Sample', url: '/src/demo/previews/volume.png', annotation: 'Center'},
    ]}));
    const objects = viewer.getByRole('button', {name: 'Objects'});
    const annotations = viewer.getByRole('button', {name: 'Annotations'});
    await objects.click();
    await annotations.click();
    const objectPanel = viewer.getByRole('group', {name: 'Objects', exact: true});
    const annotationPanel = viewer.getByRole('group', {name: 'Annotations', exact: true});
    for (const panel of [objectPanel, annotationPanel]) {
        await expect(panel).toHaveCSS('background-color', /(?:,\s*|\/\s*)0\.8\)$/);
        await expect(panel).toHaveCSS('opacity', '1');
    }
    for (const width of [1280, 375]) {
        await page.setViewportSize({width, height: 800});
        await expect(objectPanel).toBeVisible();
        await expect(annotationPanel).toBeVisible();
        const top = (await objectPanel.boundingBox())!;
        expect((await annotationPanel.boundingBox())!.y).toBeGreaterThanOrEqual(top.y + top.height);
    }
    await objects.click();
    await expect(objectPanel).toBeHidden();
    await expect(annotationPanel).toBeVisible();
    await annotations.click();
    await expect(annotationPanel).toBeHidden();
});

test('error overlay fits its viewer at desktop and narrow widths', async ({ page }) => {
    await page.setViewportSize({width: 1280, height: 900});
    await page.goto('/');
    await selectExample(page, 'Error');
    const error = page.getByRole('group', { name: 'Viewer error' });
    const warning = error.getByRole('region', {name: 'Unable to initialize viewer'});
    await expect(warning).toHaveCSS('width', '672px');
    await expect(warning.getByRole('heading')).toHaveCSS('font-size', '24px');
    await page.setViewportSize({width: 700, height: 650});
    await expect(warning).toHaveCSS('width', '512px');
    await page.setViewportSize({width: 320, height: 650});
    await warning.click();
    await page.keyboard.press('Escape');
    await expect(warning).toBeVisible();
    await expect(error.getByRole('button')).toHaveCount(0);
    await expect(warning).toContainText('No files were provided.');
    const icon = warning.locator('.viewer-error-icon');
    await expect(icon).toHaveCSS('height', '40px');
    await expect(warning.getByRole('heading')).toHaveCSS('font-size', '14px');
    await expect(warning).toHaveCSS('padding', '12px 16px');
    await expect(error.locator('.surface')).toHaveCount(0);
    const frame = (await error.boundingBox())!;
    const box = (await warning.boundingBox())!;
    expect(box.width).toBeLessThan(frame.width);
    expect(box.height).toBeLessThan(frame.height);
    expect(box.x + box.width / 2).toBeCloseTo(frame.x + frame.width / 2, 0);
    expect(box.y + box.height / 2).toBeCloseTo(frame.y + frame.height / 2, 0);
    await selectExample(page, 'Four-pane');
    const first = page.locator('#volume');
    await first.getByRole('button', {name:'Objects'}).click();
    await expect(first.getByRole('group', {name:'Objects'})).toBeVisible();
});

for (const colorScheme of ['light', 'dark'] as const) {
    test(`accessible controls in the ${colorScheme} theme`, async ({page}) => {
        await page.emulateMedia({colorScheme});
        await page.goto('/');
        const audit = () => new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']).analyze();
        for (const name of ['Four-pane', 'Image (tiled)', 'Error', 'Volume with loading']) {
            await selectExample(page, name);
            expect((await audit()).violations).toEqual([]);
        }
        const manual = page.locator('#volume-manual');
        await manual.getByRole('button', {name:'Load data'}).click();
        const options = manual.getByRole('button', {name:'Objects'});
        await expect(options).toBeVisible();
        for (const expanded of [false, true]) {
            if (expanded) await options.click();
            const result = await audit();
            expect(result.violations).toEqual([]);
        }
    });
}

test('global controls share the top pane header at wide and narrow widths', async ({page}) => {
    await page.goto('/');
    await selectExample(page, 'Image (tiled)');
    const single = page.locator('#image');
    const four = page.locator('#volume');
    await expect(single.getByRole('button', {name:'Reset camera'})).toBeVisible();
    const background = (el: Element) => getComputedStyle(el).backgroundColor;
    const barColor = await single.locator('.viewer-toolbar').evaluate(background);
    expect(barColor).toMatch(/(?:,\s*|\/\s*)0\.8\)$/);
    for (const viewer of [single, four]) {
        if (viewer === four) {
            await page.setViewportSize({width: 1280, height: 1080});
            await selectExample(page, 'Four-pane');
            await expect(four.getByRole('button', {name:'Reset camera'})).toBeVisible();
            expect(await four.locator('.pane-header').evaluateAll(headers =>
                headers.map(header => getComputedStyle(header).backgroundColor)
            )).toEqual(Array(4).fill(barColor));
            await four.getByRole('region', {name: '3D', exact: true}).getByRole('button', {name: 'Maximize'}).click();
        }
        for (const width of [1280, 1025, 768, 320]) {
            await page.setViewportSize({width, height: 1080});
            const toolbar = viewer.getByRole('group', {name: 'Viewer controls'});
            const stacked = viewer === four && width <= 1024;
            const header = viewer === single ? toolbar : stacked
                ? viewer.getByRole('region', {name: '3D', exact: true}).locator('header')
                : viewer.locator('.switcher');
            await expect(header).toBeVisible();
            const surface = (await viewer.locator('.surface').boundingBox())!;
            const bar = (await header.boundingBox())!;
            expect(bar.y).toBe(surface.y);
            expect((await toolbar.boundingBox())!.y).toBe(bar.y);
            expect((await viewer.locator('.panes').boundingBox())!.y).toBe(surface.y);
            const buttons = await toolbar.getByRole('button').all();
            for (const button of buttons) {
                const box = (await button.boundingBox())!;
                expect(box.x).toBeGreaterThanOrEqual(surface.x);
                expect(box.x + box.width).toBeLessThanOrEqual(surface.x + surface.width);
                if (stacked) {
                    const label = (await header.locator('.view-name-text').boundingBox())!;
                    expect(box.x).toBeGreaterThanOrEqual(label.x + label.width);
                    expect(box.y).toBeLessThan(bar.y + bar.height);
                }
                await button.click({trial: true});
            }
            expect(await header.evaluate(background)).toBe(barColor);
            expect(bar.x).toBe(surface.x);
            expect(bar.width).toBe(surface.width);
            if (viewer === four) {
                await expect(toolbar).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
                if (!stacked) await header.getByRole('button', {name: 'Restore'}).click({trial: true});
            }
        }
    }
});

test('only the activated viewer downloads its files and repeat activation loads once', async ({page}) => {
    const downloads: string[] = [];
    page.on('request', request => {
        if (request.resourceType() === 'fetch' && request.url().includes('/previews/')) downloads.push(request.url());
    });
    await page.goto('/');
    await expect(page.locator('#volume canvas')).toHaveCount(4);
    expect(downloads).toHaveLength(1);
    await selectExample(page, 'Image (tiled)');
    await expect(page.locator('#image canvas')).toHaveCount(1);
    await selectExample(page, 'Volume with loading');
    const volume = page.locator('#volume-manual');
    await volume.scrollIntoViewIfNeeded();
    await expect(volume.getByRole('button', {name:'Load data'})).toBeVisible();
    await expect(volume.locator('canvas')).toHaveCount(0);
    expect(downloads).toHaveLength(2);
    await volume.getByRole('button', {name:'Load data'}).evaluate(button => {
        (button as HTMLButtonElement).click();
        (button as HTMLButtonElement).click();
    });
    await volume.getByRole('region', {name: 'Axial', exact: true}).getByRole('button', {name: 'Maximize'}).click();
    await volume.getByRole('button', {name:'Restore'}).click();
    await volume.getByRole('button', {name:'Objects'}).click();
    expect(downloads).toHaveLength(3);
    expect(downloads[2]).toContain('volume.png');
});

test('autoload validates empty input, reports failures and accepts replacement inputs', async ({page}) => {
    await page.goto('/');
    await selectExample(page, 'Error');
    const viewer = page.locator('four-pane-viewer');
    await expect(viewer.getByText('No files were provided.')).toBeVisible();
    await page.route('**/missing.png', route => route.fulfill({status:404}));
    await viewer.evaluate(el => Object.assign(el, {resources: [{type:'MODEL', name:'Mesh', url:'/missing.png'}]}));
    await expect(viewer.getByRole('region', {name:'Unable to initialize viewer'})).toContainText('Could not download Mesh (HTTP 404).');
    await expect(viewer.locator('canvas')).toHaveCount(0);
    await viewer.evaluate(el => Object.assign(el, {
        resources: [{type:'MODEL_GLTF', name:'Model preview', url:'/src/demo/previews/resolution-target.png', annotation:'Center'}],
    }));
    const controls = viewer.getByRole('group', {name:'Viewer controls'});
    await expect(controls.getByRole('button')).toHaveCount(2);
    await expect(controls.getByRole('button', {name: 'Reset camera'})).toBeVisible();
    await expect(controls.getByRole('button', {name: 'Annotations'})).toBeVisible();
    await expect(viewer.getByRole('button', {name:'Reset window/level'})).toHaveCount(0);
});

test('Loader shows both download speeds, initializes with indeterminate progress, and opens the preview', async ({page}) => {
    await page.clock.install({time: new Date('2025-01-01T10:00:00Z')});
    await page.goto('/');
    await page.clock.pauseAt(new Date('2025-01-01T10:01:00Z'));
    await selectExample(page, 'Loader');
    const loader = page.getByRole('group', {name: 'Loader demo', exact: true});
    const slowName = 'ileum stack no glitch transferred colour complete-1 Segment.stl';
    const slow = loader.getByRole('progressbar', {name: slowName, exact: true});
    const medium = loader.getByRole('progressbar', {name: 'upper.ply', exact: true});
    await expect(loader.getByRole('heading', {name: 'Downloading', exact: true})).toBeVisible();
    await expect(slow).toHaveAttribute('value', '0');
    await expect(medium).toHaveAttribute('value', '0');
    const meter = (await slow.boundingBox())!;
    const title = (await loader.getByRole('status').filter({hasText: 'Downloading'}).boundingBox())!;
    expect(meter.width).toBeGreaterThan(400);
    expect(title.x + title.width / 2).toBeCloseTo(meter.x + meter.width / 2, 0);
    expect((await loader.getByTitle(slowName).boundingBox())!.y - (title.y + title.height)).toBeGreaterThanOrEqual(32);
    await page.clock.fastForward(600);
    await expect(slow).toHaveAttribute('aria-valuetext', '10%, 2/20 MB');
    await expect(medium).toHaveAttribute('aria-valuetext', '20%, 2/8 MB');
    await expect(loader.getByText('2/8 MB', {exact: true})).toHaveCSS('font-family', /monospace/);
    await expect(loader.getByText('20%', {exact: true})).toHaveCSS('font-family', /monospace/);
    await expect(loader.getByText('2/20 MB', {exact: true})).toBeVisible();
    await page.setViewportSize({width: 375, height: 800});
    const longName = loader.getByTitle(slowName, {exact: true});
    await expect(longName).toHaveCSS('text-overflow', 'ellipsis');
    expect(await longName.evaluate(el => el.scrollWidth > el.clientWidth)).toBe(true);
    expect(await loader.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
    await page.setViewportSize({width: 1280, height: 800});
    await page.clock.fastForward(900);
    await expect(slow).toHaveAttribute('value', '25');
    await expect(medium).toHaveAttribute('value', '50');
    await page.clock.fastForward(1500);
    await expect(slow).toHaveAttribute('value', '50');
    await expect(medium).toHaveAttribute('aria-valuetext', '100%, 8 MB');
    await expect(loader.getByText('100%', {exact: true})).toBeVisible();
    await expect(loader.getByText('8 MB', {exact: true})).toBeVisible();
    expect(await medium.evaluate(el => el.matches(':indeterminate'))).toBe(true);
    await page.clock.fastForward(3000);
    await expect(loader.getByRole('heading', {name: 'Downloading', exact: true})).toBeVisible();
    await expect(loader.getByText('20 MB', {exact: true})).toBeVisible();
    await expect(loader.getByRole('progressbar')).toHaveCount(2);
    await expect(loader.locator('progress:indeterminate')).toHaveCount(2);
    await expect(loader.getByText('100%', {exact: true})).toHaveCount(2);
    await expect(loader.getByRole('button', {name: 'Reset camera'})).toHaveCount(0);
    await page.clock.fastForward(2500);
    await expect(loader.getByRole('button', {name: 'Reset camera'})).toBeVisible();
    await expect(loader.getByRole('progressbar')).toHaveCount(0);
    await expect(loader.locator('canvas:visible')).toHaveCount(4);
    await selectExample(page, 'Error');
    await selectExample(page, 'Loader');
    await expect(slow).toHaveAttribute('value', '0');
});

test('the manual volume example waits for Load data', async ({page}) => {
    await page.goto('/');
    await selectExample(page, 'Volume with loading');
    const manual = page.locator('#volume-manual');
    const load = manual.getByRole('button', {name:'Load data'});
    await expect(load).toBeVisible();
    await expect(load).toHaveCSS('height', '56px');
    const fontSize = await load.evaluate(button => parseFloat(getComputedStyle(button).fontSize));
    await expect(load.locator('svg')).toHaveCSS('width', `${fontSize * 1.25}px`);
    await expect(load).toHaveCSS('column-gap', `${fontSize * 0.5}px`);
    await expect(manual.locator('canvas')).toHaveCount(0);
    await load.click();
    await expect(manual.getByRole('button', {name:'Reset window/level'})).toBeVisible();
});

test('replacing or disconnecting a loading viewer aborts its download', async ({page}) => {
    await page.goto('/');
    await selectExample(page, 'Volume with loading');
    const viewer = page.locator('#volume-manual');
    for (const action of ['replace', 'remove']) {
        const path = '/pending-' + action + '.png';
        await page.route('**' + path, () => {});
        await viewer.evaluate((el, url) => Object.assign(el, {resources:[{type:'VOLUME', name:'Pending volume', url}]}), path);
        const aborted = page.waitForEvent('requestfailed', req => req.url().endsWith(path));
        await viewer.getByRole('button', {name:'Load data'}).click();
        const meter = viewer.getByRole('progressbar', {name: path.slice(1), exact: true});
        await expect(meter).toBeVisible();
        expect(await meter.evaluate(el => el.matches(':indeterminate'))).toBe(true);
        await expect(viewer.getByText(/\d\/\d+ [\w]*B$/)).toHaveCount(0);
        if (action === 'replace') {
            await viewer.evaluate(el => Object.assign(el, {resources:[]}));
            await expect(viewer.getByText('No files were provided.')).toBeVisible();
        } else {
            await viewer.evaluate(el => el.remove());
        }
        await aborted;
    }
});

test('panels leave space below the toolbar and inside the viewer edges', async ({page}) => {
    await page.goto('/');
    for (const width of [1280, 320]) {
        await page.setViewportSize({width, height: 800});
        for (const [example, name, id] of [['Four-pane', 'Objects', '#volume'], ['Image (tiled)', 'Annotations', '#image']]) {
            await selectExample(page, example);
            const viewer = page.locator(id);
            const toolbar = viewer.getByRole('group', {name:'Viewer controls'});
            const trigger = toolbar.getByRole('button', {name});
            await trigger.click();
            const panel = toolbar.getByRole('group', {name, exact: true});
            await expect(panel).toBeVisible();
            const box = (await panel.boundingBox())!;
            const frame = (await viewer.locator('.surface').boundingBox())!;
            const bar = (await toolbar.boundingBox())!;
            expect(frame.x + frame.width - box.x - box.width).toBeCloseTo(16);
            expect(box.y - bar.y - bar.height).toBeCloseTo(16);
            expect(box.x - frame.x).toBeGreaterThanOrEqual(16);
            expect(frame.y + frame.height - box.y - box.height).toBeGreaterThanOrEqual(16);
            await trigger.click();
        }
    }
});

test('icon tooltips wait on hover and keyboard focus, and hide on Escape', async ({page}) => {
    await page.goto('/');
    const viewer = page.locator('#volume');
    const reset = viewer.getByRole('button', {name:'Reset window/level'});
    const tooltip = viewer.locator('.viewer-tooltip-label').filter({hasText:'Reset window/level'});
    await reset.hover();
    expect(await tooltip.isVisible()).toBe(false);
    await expect(tooltip).toBeVisible();
    await tooltip.hover();
    await expect(tooltip).toBeVisible();
    await page.mouse.move(0, 0);
    await expect(tooltip).toBeHidden();
    await viewer.locator('.viewer').focus();
    await page.keyboard.press('Tab');
    await expect(reset).toBeFocused();
    expect(await tooltip.isVisible()).toBe(false);
    await expect(tooltip).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(tooltip).toBeHidden();
    await expect(reset).toBeFocused();
});

test('the primary screenshot button downloads the current volume view', async ({page}) => {
    await page.goto('/');
    const volume = page.locator('#volume');
    await volume.getByRole('region', {name: 'Axial', exact: true}).getByRole('button', {name: 'Maximize'}).click();
    const capture = volume.getByRole('button', {name:'Save screenshot'});
    await expect(capture).toHaveCSS('background-color', 'rgb(6, 111, 209)');
    const pendingDownload = page.waitForEvent('download');
    await capture.click();
    const download = await pendingDownload;
    expect(download.suggestedFilename()).toBe('volume-screenshot.png');
    expect(await download.failure()).toBeNull();
});
