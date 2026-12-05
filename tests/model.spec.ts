import {expect, test, type Page} from '@playwright/test';
import {Buffer} from 'node:buffer';
import type {ModelViewerElement} from '@google/model-viewer';

test.use({
    viewport: {width: 800, height: 710},
    launchOptions: {args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader']},
});

function makeGLB() {
    const positions = Buffer.from(new Float32Array([-1, -1, 0, 1, -1, 0, 0, 1, 0]).buffer);
    const document = {
        asset: {version: '2.0'},
        scene: 0,
        scenes: [{nodes: [0]}],
        nodes: [{mesh: 0}],
        meshes: [{primitives: [{attributes: {POSITION: 0}}]}],
        accessors: [{bufferView: 0, componentType: 5126, count: 3, type: 'VEC3', min: [-1, -1, 0], max: [1, 1, 0]}],
        bufferViews: [{buffer: 0, byteLength: positions.length}],
        buffers: [{byteLength: positions.length}],
    };
    const json = JSON.stringify(document);
    const padded = Buffer.from(json.padEnd(Math.ceil(json.length / 4) * 4));
    const glb = Buffer.alloc(28 + padded.length + positions.length);
    glb.write('glTF');
    glb.writeUInt32LE(2, 4);
    glb.writeUInt32LE(glb.length, 8);
    glb.writeUInt32LE(padded.length, 12);
    glb.write('JSON', 16);
    padded.copy(glb, 20);
    glb.writeUInt32LE(positions.length, 20 + padded.length);
    glb.write('BIN\0', 24 + padded.length);
    positions.copy(glb, 28 + padded.length);
    return glb;
}

const glb = makeGLB();

async function mockAssets(page: Page) {
    const requests: string[] = [];
    await page.route(url => /^\/(original|replacement|missing)\.glb$/.test(url.pathname), async route => {
        const url = new URL(route.request().url());
        requests.push(url.pathname);
        if (url.pathname === '/missing.glb') await route.fulfill({status: 404});
        else await route.fulfill({contentType: 'model/gltf-binary', body: glb});
    });
    await page.route('**/test-poster.svg', async route => {
        requests.push('/test-poster.svg');
        await route.fulfill({
            contentType: 'image/svg+xml',
            body: '<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32"><rect width="32" height="32" fill="teal"/></svg>',
        });
    });
    return requests;
}

async function openAnnotations(page: Page) {
    const toggle = page.getByRole('button', {name: 'Annotations', exact: true});
    await expect(toggle).toBeVisible();
    if (await toggle.getAttribute('aria-expanded') === 'false') await toggle.click();
    return page.getByRole('group', {name: 'Annotations', exact: true});
}

test('Model defers the model and poster requests and reports invalid input and load failures', async ({page}) => {
    const requests = await mockAssets(page);
    await page.goto('/tests/fixtures/model.html?source=/missing.glb');
    const load = page.getByRole('button', {name: 'Load data'});
    await expect(load).toBeVisible();
    await expect(page.locator('model-viewer')).toHaveCount(0);
    expect(requests).toEqual([]);

    await load.click();
    await expect(page.getByRole('alert')).toContainText('Could not load the 3D model');
    expect(requests).toContain('/missing.glb');

    await page.goto('/tests/fixtures/model.html?multiple');
    await expect(page.getByRole('alert')).toContainText('Provide exactly one MODEL_GLTF resource with a URL.');
    await page.goto('/tests/fixtures/model.html?empty');
    await expect(page.getByRole('alert')).toContainText('No files were provided.');
    await page.goto('/tests/fixtures/model.html?source=%20');
    await expect(page.getByRole('alert')).toContainText('Provide exactly one MODEL_GLTF resource with a URL.');
    expect(requests).not.toContain('/original.glb');
    expect(requests).not.toContain('/replacement.glb');
});

test('Model autoloads a GLB, saves pin geometry, honors ownership, and captures PNG', async ({page}) => {
    const requests = await mockAssets(page);
    await page.goto('/tests/fixtures/model.html?auto');
    await expect(page.getByRole('button', {name: 'Load data'})).toHaveCount(0);
    const panel = await openAnnotations(page);
    const model = page.locator('model-viewer');
    await expect(model).toHaveAttribute('ar-modes', 'webxr scene-viewer quick-look');
    await expect(model).toHaveJSProperty('poster', '/test-poster.svg');
    expect(requests).toContain('/original.glb');
    expect(requests).toContain('/test-poster.svg');
    await expect(panel.getByText('Owned pin')).toBeVisible();
    await expect(panel.getByText('Other pin')).toBeVisible();
    await expect(panel.getByRole('button', {name: 'Edit Other pin'})).toHaveCount(0);
    await expect(panel.getByRole('button', {name: 'Delete Other pin'})).toHaveCount(0);

    await expect(model.locator('.hotspot')).toHaveCount(2);
    await expect(model.locator('.hotspot-label')).toHaveCount(2);
    await panel.getByRole('checkbox', {name: 'Show labels'}).uncheck();
    await expect(model.locator('.hotspot-label')).toHaveCount(0);
    await expect(model.locator('.hotspot')).toHaveCount(2);
    await panel.getByRole('checkbox', {name: 'Show labels'}).check();
    await panel.getByRole('checkbox', {name: 'Show pins'}).uncheck();
    await expect(model.locator('.hotspot')).toHaveCount(0);
    await panel.getByRole('checkbox', {name: 'Show pins'}).check();

    const result = page.getByLabel('Callback result');
    await panel.getByRole('button', {name: 'Add pin'}).click();
    const bounds = (await model.boundingBox())!;
    const x = bounds.x + bounds.width / 2;
    const y = bounds.y + bounds.height / 2;
    await expect.poll(() => model.evaluate((element, point) =>
        !!(element as ModelViewerElement).positionAndNormalFromPoint(...point), [x, y] as const)).toBe(true);
    page.once('dialog', dialog => dialog.accept('New pin'));
    await page.mouse.click(x, y);
    await expect(result).toContainText('"action":"create"');
    const created = JSON.parse((await result.textContent())!);
    expect(created.model).toBe('Original model');
    expect(created.annotation.selector.normal).toBe('0m 0m 1m');
    expect(created.annotation.selector.position).toMatch(/ 0m$/);

    await expect(panel.getByText('Saved New pin')).toBeVisible();
    const slot = 'hotspot-00000000-0000-4000-a000-000000000001';
    const saved = model.locator(`[slot="${slot}"]`);
    await expect(saved).toHaveAttribute('data-normal', created.annotation.selector.normal);
    await expect(saved).toHaveAttribute('data-position', created.annotation.selector.position);
    await expect.poll(() => model.evaluate((element, name) =>
        (element as ModelViewerElement).queryHotspot(name)?.position.toString(), slot))
        .toBe(created.annotation.selector.position);
    page.once('dialog', dialog => dialog.accept('Edited pin'));
    await panel.getByRole('button', {name: 'Edit Saved New pin'}).click();
    await expect(panel.getByText('Saved Edited pin')).toBeVisible();
    await expect(saved.locator('.hotspot-label')).toHaveText('Saved Edited pin');
    page.once('dialog', dialog => dialog.accept());
    await panel.getByRole('button', {name: 'Delete Saved Edited pin'}).click();
    await expect(result).toHaveText('delete Original model 00000000-0000-4000-a000-000000000001');
    await expect(saved).toHaveCount(0);

    await model.evaluate(element => { (element as ModelViewerElement).cameraOrbit = '35deg 30deg 150%'; });
    await page.getByRole('button', {name: 'Reset camera'}).click();
    await expect(model).toHaveJSProperty('cameraOrbit', '0deg 75deg 105%');
    await page.getByRole('button', {name: 'Save screenshot'}).click();
    await expect(result).toHaveText(/^image\/png [1-9]\d*$/);
});

test('Model autoloads a replacement while the previous GLB is still downloading', async ({page}) => {
    await mockAssets(page);
    let finishDownload: () => void;
    const downloading = new Promise<void>(resolve => { finishDownload = resolve; });
    await page.route('**/original.glb', async route => {
        await downloading;
        await route.fulfill({status: 404});
    });
    try {
        const originalRequest = page.waitForRequest('**/original.glb');
        await page.goto('/tests/fixtures/model.html?auto&edit');
        await originalRequest;
        const toolbar = page.getByRole('group', {name: 'Viewer controls'});
        const loading = toolbar.getByRole('status').filter({hasText: 'Loading data…'});
        const spinner = loading.locator('.loading-spinner');
        await expect(spinner).toBeVisible();
        await expect(spinner).toHaveCSS('mask-image', /data:image/);
        const reset = toolbar.getByRole('button', {name: 'Reset camera'});
        await expect(reset).toBeDisabled();
        const annotations = toolbar.getByRole('button', {name: 'Annotations', exact: true});
        await expect(annotations).toBeDisabled();
        const [indicator, firstButton, lastButton, bar] = await Promise.all([
            spinner.boundingBox(), reset.boundingBox(), toolbar.getByRole('button').last().boundingBox(), toolbar.boundingBox(),
        ]);
        expect(firstButton!.x - (indicator!.x + indicator!.width)).toBeGreaterThanOrEqual(12);
        expect(bar!.x + bar!.width - lastButton!.x - lastButton!.width).toBeLessThan(12);
        await page.getByRole('button', {name: 'Replace model'}).click();
        const panel = await openAnnotations(page);
        await expect(spinner).toHaveCount(0);
        await expect(annotations).toBeEnabled();
        await expect(panel.getByRole('button', {name: 'Edit Replacement pin'})).toBeVisible();
        await expect(page.getByRole('button', {name: 'Load data'})).toHaveCount(0);

        const failure = page.waitForResponse('**/original.glb');
        finishDownload!();
        await failure;
        await expect(page.getByRole('alert')).toHaveCount(0);
        await expect(panel.getByText('Replacement pin')).toBeVisible();
    } finally {
        finishDownload!();
    }
});

test('Model gates replacements and aborts annotation reads on replacement and teardown', async ({page}) => {
    const requests = await mockAssets(page);
    await page.goto('/tests/fixtures/model.html');
    await page.getByRole('checkbox', {name: 'Defer annotation load'}).check();
    const load = page.getByRole('button', {name: 'Load data'});
    await load.click();
    await openAnnotations(page);
    await expect(page.getByText('Working on annotations…')).toBeVisible();

    const aborts = page.getByLabel('Aborted annotation loads');
    await page.getByRole('button', {name: 'Replace model'}).click();
    await expect(aborts).toHaveText('1');
    await expect(load).toBeVisible();
    expect(requests).not.toContain('/replacement.glb');
    await load.click();
    const panel = await openAnnotations(page);
    await expect(panel.getByText('Replacement pin')).toBeVisible();

    await page.getByRole('button', {name: 'Finish old annotation load'}).click();
    await openAnnotations(page);
    await expect(panel.getByText('Stale pin')).toHaveCount(0);
    await expect(panel.getByText('Replacement pin')).toBeVisible();

    await page.getByRole('button', {name: 'Restore original model'}).click();
    await expect(load).toBeVisible();
    await expect(page.locator('model-viewer')).toHaveCount(0);
    await load.click();
    await openAnnotations(page);
    await expect(page.getByText('Working on annotations…')).toBeVisible();
    await page.getByRole('button', {name: 'Unmount viewer'}).click();
    await expect(aborts).toHaveText('2');
    await expect(page.locator('model-viewer')).toHaveCount(0);
});
