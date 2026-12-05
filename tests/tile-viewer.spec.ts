import { expect, test, type Locator } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { copyFile, mkdir, mkdtemp, readFile, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { PNG } from 'pngjs';
import { preview, type PreviewServer } from 'vite';
import { generate } from '../cli/tiles/generate.ts';
import { stack } from './fixtures/tileStack.ts';

test.describe.configure({mode: 'default'});
test.use({launchOptions: {args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader']}});

let folder: string;
let server: PreviewServer;
let origin: string;
const requests = new Set<string>();
const demoManifest = '/examples/tile/5um_t_0_p_0_g_1/dataset.json';
const scan = process.env.TILE_DATASET;

test.beforeAll(async () => {
    folder = await mkdtemp(join(tmpdir(), 'tile-viewer-'));
    const site = join(folder, 'site');
    const host = join(site, 'host');
    const data = join(site, 'data');
    await mkdir(host, {recursive: true});
    await mkdir(data);
    await copyFile('tests/fixtures/tile-host.html', join(host, 'index.html'));
    const input = join(folder, 'phantom.tif');
    await writeFile(input, stack([96, 80, 65], 16, true));
    await generate(input, join(data, 'small'), '1,1,2');
    if (scan) await symlink(resolve(scan), join(data, 'scan'), 'dir');
    execFileSync(process.execPath, ['node_modules/vite/bin/vite.js', 'build', '-c', 'vite.lib.config.ts',
        '--outDir', join(site, 'bundles/viewers'), '--base', '/bundles/viewers/']);
    server = await preview({configFile: false, appType: 'mpa', build: {outDir: site},
        preview: {host: '127.0.0.1', port: 0, cors: true}});
    const address = server.httpServer.address();
    if (!address || typeof address === 'string') throw new Error('Missing HTTP port');
    origin = 'http://127.0.0.1:' + address.port;
    server.httpServer.on('request', req => requests.add(req.url!));
});

test.afterAll(async () => {
    await server?.close();
    if (folder) await rm(folder, {recursive: true, force: true});
});

async function pixels(panel: Locator) {
    const png = PNG.sync.read(await panel.screenshot({
        style: '.pane-local, .pane-header, .viewer-toolbar { visibility: hidden !important; }',
    }));
    const shades = new Set<number>();
    let brightness = 0;
    for (let y = Math.floor(png.height * .2); y < png.height * .8; y += 3) {
        for (let x = Math.floor(png.width * .2); x < png.width * .8; x += 3) {
            if (Math.abs(x - png.width / 2) < 4 || Math.abs(y - png.height / 2) < 4) continue;
            const i = 4 * (y * png.width + x);
            const gray = png.data[i];
            if (gray === png.data[i + 1] && gray === png.data[i + 2]) {
                shades.add(gray);
                brightness += gray;
            }
        }
    }
    return {shades: shades.size, brightness};
}

test('Tile demo loads a redirected dataset, releases it on tab changes and remounts', async ({page}) => {
    await page.route('**' + demoManifest, route => route.fulfill({
        status: 302, headers: {Location: origin + '/data/small/dataset.json'},
    }));
    await page.goto('/');
    const tile = page.getByRole('button', {name: 'Volume (tiled)', exact: true});
    await tile.click();
    const group = page.getByRole('group', {name: 'phantom', exact: true});
    const z = group.getByRole('slider', {name: 'Z slice', exact: true});
    await expect(z).toHaveValue('32');
    await expect.poll(async () => (await pixels(group.locator('.neuroglancer-rendered-data-panel').first())).shades,
        {timeout: 15000}).toBeGreaterThan(10);
    const chunkWorker = page.workers().find(worker => worker.url().includes('chunk_worker.bundle'));
    expect(chunkWorker).toBeDefined();
    await page.getByRole('button', {name: 'Base', exact: true}).click();
    await expect(group).toHaveCount(0);
    await expect.poll(() => page.workers().includes(chunkWorker!)).toBe(false);
    await tile.click();
    await expect(z).toHaveValue('32');
    await expect(page).toHaveTitle('Viewers Demo');
});

test('built viewer gates requests, renders the converted pyramid and supports resource replacement', async ({page}) => {
    const errors: string[] = [];
    requests.clear();
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(origin + '/host/');
    const panels = page.locator('.neuroglancer-rendered-data-panel');
    await expect(page.getByRole('button', {name: 'Load data'})).toBeVisible();
    expect([...requests].filter(url => url.startsWith('/data/'))).toEqual([]);
    let releaseManifest!: () => void;
    const manifestPending = new Promise<void>(resolve => { releaseManifest = resolve; });
    await page.route('**/data/small/dataset.json', async route => {
        await manifestPending;
        await route.continue();
    }, {times: 1});
    await page.getByRole('button', {name: 'Load data'}).click();
    const toolbar = page.getByRole('group', {name: 'Viewer controls'});
    const globalButtons = ['Reset camera', 'Contrast'];
    try {
        await expect(toolbar.locator('.loading-spinner')).toBeVisible();
        for (const name of globalButtons) await expect(toolbar.getByRole('button', {name, exact: true})).toBeDisabled();
    } finally {
        releaseManifest();
    }
    await expect(panels).toHaveCount(4);
    for (const name of globalButtons) await expect(toolbar.getByRole('button', {name, exact: true})).toBeEnabled();
    const nativePanes = Object.fromEntries(['3D', 'XY', 'XZ', 'YZ'].map(name =>
        [name, page.locator(`[data-tile-pane="${name}"]`)]));
    const [view3d, xyView, xzView, yzView] = await Promise.all(
        Object.values(nativePanes).map(pane => pane.boundingBox()));
    expect(view3d!.y).toBe(xyView!.y);
    expect(xzView!.y).toBe(yzView!.y);
    expect(view3d!.x).toBe(xzView!.x);
    expect(xyView!.x).toBe(yzView!.x);
    expect(view3d!.x).toBeLessThan(xyView!.x);
    expect(view3d!.y).toBeLessThan(xzView!.y);
    await expect(page.locator('.surface > canvas')).toHaveCount(1);
    expect(await panels.first().evaluate(el => getComputedStyle(el).touchAction)).toBe('none');
    for (const panel of await panels.all()) {
        await expect.poll(async () => (await pixels(panel)).shades, {timeout: 15000}).toBeGreaterThan(10);
    }
    expect([...requests].some(url => /^\/data\/small\/volume\/\d+\/\d+-\d+_/.test(url))).toBe(true);
    const xy = page.getByRole('group', {name: 'XY controls', exact: true});
    const z = xy.getByRole('slider', {name: 'Z slice', exact: true});
    await z.press('ArrowRight');
    await expect(z).toHaveValue('33');
    await z.press('End');
    await expect(z).toHaveValue('64');
    const xyPane = nativePanes.XY;
    const bounds = (await xyPane.boundingBox())!;
    await xyPane.click({button: 'right', position: {x: bounds.width * .65, y: bounds.height * .65}});
    await expect(page.getByRole('slider', {name: 'Y slice', exact: true})).not.toHaveValue('40');
    await page.getByRole('button', {name: 'Reset camera'}).click();
    await expect(z).toHaveValue('32');
    await expect(page.getByRole('slider', {name: 'Y slice', exact: true})).toHaveValue('40');
    await expect(page.getByRole('button', {name: 'Sections', exact: true})).toHaveCount(0);
    const before3dZoom = await pixels(nativePanes['3D']);
    const view3dControls = page.getByRole('group', {name: '3D controls', exact: true});
    await expect(toolbar.getByRole('button', {name: /Zoom/})).toHaveCount(0);
    await view3dControls.getByRole('button', {name: 'Zoom in', exact: true}).click();
    await expect.poll(async () => (await pixels(nativePanes['3D'])).brightness).not.toBe(before3dZoom.brightness);
    await view3dControls.getByRole('button', {name: 'Zoom out', exact: true}).click();
    const beforeZoom = await pixels(xyPane);
    const otherSlice = await pixels(nativePanes.XZ);
    await xy.getByRole('button', {name: 'Zoom in'}).click();
    await expect.poll(async () => (await pixels(xyPane)).brightness).not.toBe(beforeZoom.brightness);
    expect(await pixels(nativePanes.XZ)).toEqual(otherSlice);
    await page.getByRole('button', {name: 'Reset camera'}).click();
    const before = (await pixels(xyPane)).brightness;
    const contrast = page.getByRole('button', {name: 'Contrast'});
    await contrast.click();
    await expect(page.getByRole('group', {name: 'Shared contrast'})).toBeVisible();
    const white = page.getByLabel('White');
    const initial = await white.inputValue();
    await white.fill('10000');
    await white.press('Tab');
    await contrast.click();
    await expect.poll(async () => (await pixels(xyPane)).brightness).toBeGreaterThan(before * 1.1);
    await contrast.click();
    await page.getByRole('button', {name: 'Auto', exact: true}).click();
    await expect(white).toHaveValue(initial);
    await page.getByRole('button', {name: 'Missing manifest'}).click();
    await expect(page.getByRole('button', {name: 'Load data'})).toBeVisible();
    expect(requests.has('/data/missing.json')).toBe(false);
    await page.getByRole('button', {name: 'Load data'}).click();
    await expect(page.getByText(/HTTP 404/)).toBeVisible();
    await expect(panels).toHaveCount(0);
    await page.getByRole('button', {name: 'Reopen'}).click();
    await expect(page.getByRole('button', {name: 'Load data'})).toBeVisible();
    await page.getByRole('button', {name: 'Load data'}).click();
    await expect(panels).toHaveCount(4);
    await expect(view3dControls.getByRole('button', {name: 'Zoom in', exact: true})).toBeVisible();
    await expect(page.getByRole('button', {name: 'Save screenshot'})).toHaveCount(0);
    await page.getByRole('button', {name: 'Invalid resources'}).click();
    await expect(page.getByText(/Provide exactly one VOLUME_TILED resource/)).toBeVisible();
    await expect(panels).toHaveCount(0);
    expect(errors).toEqual([]);
});

test('native rendering and pointer input follow maximized and stacked layouts', async ({page}) => {
    await page.goto(origin + '/host/?autoload&screenshot');
    const xy = page.locator('[data-tile-pane="XY"]');
    const xz = page.locator('[data-tile-pane="XZ"]');
    const yz = page.locator('[data-tile-pane="YZ"]');
    const perspective = page.locator('[data-tile-pane="3D"]');
    async function expectScreenshot() {
        const canvas = page.locator('.surface > canvas');
        const expected = await canvas.evaluate((el: HTMLCanvasElement) => [el.width, el.height]);
        await page.getByRole('button', {name: 'Save screenshot', exact: true}).click();
        const image = page.getByAltText('Captured screenshot', {exact: true});
        await expect(image).toHaveAttribute('data-type', 'image/png');
        const png = PNG.sync.read(Buffer.from(await image.evaluate(async (el: HTMLImageElement) => {
            const response = await fetch(el.src);
            return Array.from(new Uint8Array(await response.arrayBuffer()));
        })));
        expect([png.width, png.height]).toEqual(expected);
        expect(new Set(png.data.filter((_, i) => i % 4 === 0)).size).toBeGreaterThan(10);
    }
    async function expectSliderBelowZoom(name: string) {
        const pane = (await page.locator(`[data-tile-pane="${name}"]`).boundingBox())!;
        const controls = page.getByRole('group', {name: `${name} controls`, exact: true});
        const sliderStrip = controls.locator('.slice-slider');
        await expect(sliderStrip).toHaveCSS('background-color', /(?:,\s*|\/\s*)0\.8\)$/);
        const slider = (await sliderStrip.boundingBox())!;
        const zoom = (await controls.getByRole('button', {name: 'Zoom in', exact: true}).boundingBox())!;
        expect(slider.width).toBeCloseTo(pane.width);
        expect(pane.y + pane.height - slider.y - slider.height).toBeCloseTo(0);
        expect(pane.x + pane.width - zoom.x - zoom.width).toBeCloseTo(4);
        expect(slider.y).toBeGreaterThan(zoom.y + zoom.height);
    }
    await expect(xy).toBeVisible();
    const zoom3d = page.getByRole('group', {name: '3D controls', exact: true});
    await expect(zoom3d).toBeVisible();
    const [controls, pane] = await Promise.all([zoom3d.boundingBox(), perspective.boundingBox()]);
    expect(pane!.x + pane!.width - controls!.x - controls!.width).toBeCloseTo(4);
    expect(pane!.y + pane!.height - controls!.y - controls!.height).toBeCloseTo(4);
    for (const name of ['XY', 'XZ', 'YZ']) await expectSliderBelowZoom(name);
    const gridWidth = (await xy.boundingBox())!.width;
    await page.getByRole('region', {name: 'XY', exact: true}).getByRole('button', {name: 'Maximize'}).click();
    await expect(perspective).toBeHidden();
    await expect(xz).toBeHidden();
    await expect(yz).toBeHidden();
    expect((await xy.boundingBox())!.width).toBeGreaterThan(gridWidth * 1.9);
    await expectSliderBelowZoom('XY');
    await expect.poll(async () => (await pixels(xy)).shades).toBeGreaterThan(10);
    await expectScreenshot();
    await page.getByRole('button', {name: 'Restore', exact: true}).click();
    await expect(perspective).toBeVisible();

    await page.setViewportSize({width: 390, height: 900});
    const selector = page.getByRole('combobox', {name: 'Slice view'});
    await expect(selector).toHaveValue('XY');
    await selector.selectOption('YZ');
    await expect(xy).toBeHidden();
    await expect(xz).toBeHidden();
    await expect(yz).toBeVisible();
    await expectSliderBelowZoom('YZ');
    const top = (await perspective.boundingBox())!;
    const bottom = (await yz.boundingBox())!;
    expect(bottom.x).toBe(top.x);
    expect(bottom.y).toBeGreaterThanOrEqual(top.y + top.height - 1);
    await expect.poll(async () => (await pixels(yz)).shades).toBeGreaterThan(10);
    await expectScreenshot();
    await yz.click({button: 'right', position: {x: bottom.width * .55, y: bottom.height * .55}});
    await selector.selectOption('XY');
    await expect(page.getByRole('slider', {name: 'Z slice', exact: true})).not.toHaveValue('32');
    await page.getByRole('button', {name: 'Missing manifest'}).click();
    await expect(page.getByText(/HTTP 404/)).toBeVisible();
    await page.getByRole('button', {name: 'Reopen'}).click();
    await expect(page.getByRole('slider', {name: 'Z slice', exact: true})).toHaveValue('32');
});

test('full scan streams coarse then finer chunks from the built library', async ({page, context}) => {
    test.skip(!scan, 'Set TILE_DATASET to a full scan export to run the streaming acceptance test.');
    test.setTimeout(180000);
    const external: string[] = [];
    const errors: string[] = [];
    const downloaded = new Set<string>();
    const failedChunks: string[] = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('response', response => {
        const path = new URL(response.url()).pathname;
        if (!/^\/data\/scan\/volume\/\d+\/\d+-\d+_/.test(path)) return;
        if (response.ok()) downloaded.add(path);
        else failedChunks.push(`${response.status()} ${path}`);
    });
    await context.route(/^https?:/, route => {
        if (new URL(route.request().url()).origin === origin) return route.continue();
        external.push(route.request().url());
        return route.abort();
    });
    requests.clear();
    await page.goto(origin + '/host/?autoload&manifest=/data/scan/dataset.json');
    const panels = page.locator('.neuroglancer-rendered-data-panel');
    await expect(panels).toHaveCount(4);
    for (const panel of await panels.all()) {
        await expect.poll(async () => (await pixels(panel)).shades, {timeout: 30000}).toBeGreaterThan(10);
    }
    const info = JSON.parse(await readFile(join(scan!, 'volume/info'), 'utf8'));
    const total = info.scales.reduce((sum: number, scale: {size: number[], chunk_sizes: number[][]}) =>
        sum + scale.size.reduce((n, dim, i) => n * Math.ceil(dim / scale.chunk_sizes[0][i]), 1), 0);
    const finest = () => Math.min(...Array.from(downloaded, url => Number(url.split('/')[4])));
    const spinner = page.getByRole('status').filter({hasText: 'Loading tiles…'});
    await expect(spinner).toHaveCount(0, {timeout: 30000});
    await expect.poll(() => downloaded.size).toBeGreaterThan(0);
    const initial = downloaded.size;
    expect(initial).toBeGreaterThan(0);
    expect(initial).toBeLessThan(total);
    const initialLevel = finest();
    const perspective = page.locator('[data-tile-pane="3D"]');
    let releaseChunks!: () => void;
    const heldChunks = new Promise<void>(resolve => { releaseChunks = resolve; });
    await context.route(url => {
        const chunk = /^\/data\/scan\/volume\/(\d+)\/\d+-\d+_/.exec(url.pathname);
        return url.origin === origin && !!chunk && Number(chunk[1]) < initialLevel;
    }, async route => {
        await heldChunks;
        await route.continue().catch(() => {});
    });
    await perspective.hover();
    await page.keyboard.down('Control');
    try {
        for (let i = 0; i < 5; i++) await page.mouse.wheel(0, -120);
    } finally {
        await page.keyboard.up('Control');
    }
    try {
        await expect(spinner).toBeVisible();
        await expect(page.getByRole('group', {name: '3D controls'}).getByRole('button', {name: 'Zoom out'})).toBeEnabled();
    } finally {
        releaseChunks();
    }
    await expect.poll(finest, {timeout: 30000}).toBeLessThan(initialLevel);
    await expect(spinner).toHaveCount(0, {timeout: 30000});
    await expect.poll(async () => (await pixels(perspective)).shades, {timeout: 30000}).toBeGreaterThan(10);
    const urls = [...requests];
    for (const asset of ['chunk_worker.bundle', 'async_computation.bundle', 'libpng']) {
        expect(urls.some(url => url.startsWith('/bundles/viewers/') && url.includes(asset))).toBe(true);
    }
    expect(urls.some(url => /\.tiff?(\?|$)/i.test(url))).toBe(false);
    expect(external).toEqual([]);
    expect(failedChunks).toEqual([]);
    expect(errors).toEqual([]);
    console.log(`Full scan: ${initial}/${total} chunks initially, finest level ${initialLevel} → ${finest()}.`);
});
