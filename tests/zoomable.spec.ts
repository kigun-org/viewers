import {expect, test, type Page} from '@playwright/test';
import {PNG} from 'pngjs';

test.use({viewport: {width: 800, height: 710}});

async function openAnnotations(page: Page) {
    const toggle = page.getByRole('button', {name: 'Annotations', exact: true});
    await expect(toggle).toBeVisible();
    if (await toggle.getAttribute('aria-expanded') === 'false') await toggle.click();
}

test('Zoomable defers its source request and exposes configuration and load errors', async ({page}) => {
    let requests = 0;
    await page.route(url => url.pathname === '/bad-image.json', async route => {
        requests++;
        await route.fulfill({status: 404});
    });

    await page.goto('/tests/fixtures/scalebar.html?manual&source=/bad-image.json');
    const load = page.getByRole('button', {name: 'Load data'});
    await expect(load).toBeVisible();
    await expect(page.locator('.openseadragon-container')).toHaveCount(0);
    expect(requests).toBe(0);
    await load.click();
    await expect(page.getByText('Unable to initialize viewer')).toBeVisible();
    expect(requests).toBe(1);

    await page.goto('/tests/fixtures/scalebar.html?multiple&source=/bad-image.json');
    await expect(page.getByText('Provide exactly one IMAGE_TILED resource with a URL.')).toBeVisible();
    expect(requests).toBe(1);
});

test('Image (tiled) shows the toolbar spinner while zoom tiles are pending', async ({page}) => {
    const tile = new PNG({width: 256, height: 256});
    tile.data.fill(255);
    const body = PNG.sync.write(tile);
    await page.route(url => url.pathname === '/streaming.dzi', route => route.fulfill({
        contentType: 'application/xml',
        body: '<Image xmlns="http://schemas.microsoft.com/deepzoom/2008" TileSize="256" Overlap="0" Format="png"><Size Width="2048" Height="2048" /></Image>',
    }));
    let holdTiles = false;
    let releaseTiles!: () => void;
    const pending = new Promise<void>(resolve => { releaseTiles = resolve; });
    await page.route('**/streaming_files/**/*.png', async route => {
        if (holdTiles) await pending;
        await route.fulfill({contentType: 'image/png', body});
    });
    await page.goto('/tests/fixtures/scalebar.html?source=/streaming.dzi');
    const toolbar = page.getByRole('group', {name: 'Viewer controls'});
    const zoom = toolbar.getByRole('button', {name: 'Zoom in', exact: true});
    await expect(zoom).toBeEnabled();
    holdTiles = true;
    const spinner = toolbar.getByRole('status').filter({hasText: 'Loading tiles…'});
    try {
        await zoom.click();
        await expect(spinner).toBeVisible();
        await expect(zoom).toBeEnabled();
    } finally {
        releaseTiles();
    }
    await expect(spinner).toHaveCount(0);
});

test('Zoomable uses annotation callbacks, enforces ownership, and preserves persisted state on failure', async ({page}) => {
    await page.goto('/tests/fixtures/scalebar.html?annotations');
    await page.getByRole('button', {name: 'Load data'}).click();
    await openAnnotations(page);
    await expect(page.getByText('Owned region', {exact: true})).toBeVisible();
    await expect(page.getByText('Other region', {exact: true})).toBeVisible();
    await expect(page.getByRole('button', {name: 'Edit Other region'})).toHaveCount(0);

    page.once('dialog', dialog => dialog.accept('Updated region'));
    await page.getByRole('button', {name: 'Edit Owned region'}).click();
    await expect(page.getByText('Updated region', {exact: true})).toBeVisible();
    await expect(page.locator('output')).toHaveText('update Original image RECTANGLE');

    await page.getByRole('checkbox', {name: 'Reject writes'}).check();
    await openAnnotations(page);
    page.once('dialog', dialog => dialog.accept('Rejected region'));
    await page.getByRole('button', {name: 'Edit Updated region'}).click();
    await expect(page.getByRole('alert')).toHaveText('Could not update annotation: Writes disabled');
    await expect(page.getByText('Updated region', {exact: true})).toBeVisible();
    page.once('dialog', dialog => dialog.accept());
    await page.getByRole('button', {name: 'Delete Updated region'}).click();
    await expect(page.getByRole('alert')).toHaveText('Could not delete annotation: Writes disabled');
    await expect(page.getByText('Updated region', {exact: true})).toBeVisible();

    await page.getByRole('checkbox', {name: 'Reject writes'}).uncheck();
    await openAnnotations(page);
    await page.getByRole('button', {name: 'Edit annotations'}).click();
    page.once('dialog', dialog => dialog.accept('New rectangle'));
    await page.getByRole('button', {name: 'Add rectangle'}).click();
    await page.mouse.click(350, 250);
    await page.mouse.move(475, 350, {steps: 10});
    await page.mouse.click(475, 350);
    await expect(page.getByText('New rectangle', {exact: true})).toBeVisible();
    await expect(page.locator('output')).toHaveText('create Original image RECTANGLE');
    page.once('dialog', dialog => dialog.accept());
    await page.getByRole('button', {name: 'Delete New rectangle'}).click();
    await expect(page.getByText('New rectangle', {exact: true})).toHaveCount(0);
    await expect(page.locator('output')).toHaveText(/^delete Original image /);

    await page.getByRole('button', {name: 'Save screenshot'}).click();
    await expect(page.locator('output')).toHaveText(/^image\/png [1-9]\d*$/);
});

test('annotation load failures retain resource annotations and stale loads are aborted', async ({page}) => {
    await page.goto('/tests/fixtures/scalebar.html?annotations');
    await page.getByRole('checkbox', {name: 'Defer load'}).check();
    await page.getByRole('button', {name: 'Load data'}).click();
    await openAnnotations(page);
    await expect(page.getByText('Working on annotations…')).toBeVisible();

    await page.getByRole('button', {name: 'Replace image'}).click();
    await expect(page.locator('output')).toHaveText('Load aborted');
    await page.getByRole('button', {name: 'Load data'}).click();
    await openAnnotations(page);
    await expect(page.getByRole('alert')).toHaveText('Could not load annotations: Load unavailable');
    await expect(page.getByText('Replacement region', {exact: true})).toBeVisible();

    await page.getByRole('button', {name: 'Finish old load'}).click();
    await openAnnotations(page);
    await expect(page.getByText('Replacement region', {exact: true})).toBeVisible();
    await expect(page.getByText('Stale region', {exact: true})).toHaveCount(0);
});

test('a rejected geometry update restores the rendered and saved rectangle', async ({page}) => {
    await page.goto('/tests/fixtures/scalebar.html?annotations');
    await page.getByRole('checkbox', {name: 'Reject writes'}).check();
    await page.getByRole('button', {name: 'Load data'}).click();
    await openAnnotations(page);
    await page.getByRole('button', {name: 'Edit annotations'}).click();

    // The fixture's owned rectangle begins at (200, 200) in its 1600 × 800 image.
    await page.mouse.click(140, 240);
    const handle = page.locator('.a9s-corner-handle-topleft .a9s-handle-buffer');
    await expect(handle).toBeVisible();
    const before = (await handle.boundingBox())!;
    const x = before.x + before.width / 2;
    const y = before.y + before.height / 2;

    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x - 30, y - 20, {steps: 10});
    await page.mouse.up();
    await page.mouse.click(380, 250);
    await openAnnotations(page);
    await expect(page.getByRole('alert')).toHaveText('Could not update annotation: Writes disabled');
    const callback = page.locator('output');
    const submitted = await callback.getAttribute('data-submitted-width');
    expect(submitted).not.toBeNull();
    expect(Math.abs(Number(submitted) - 160)).toBeGreaterThan(10);

    await page.mouse.click(140, 240);
    await expect(handle).toBeVisible();
    const restored = (await handle.boundingBox())!;
    expect(restored.x).toBeCloseTo(before.x, 0);
    expect(restored.y).toBeCloseTo(before.y, 0);

    await page.getByRole('checkbox', {name: 'Reject writes'}).uncheck();
    await openAnnotations(page);
    page.once('dialog', dialog => dialog.accept('Renamed region'));
    await page.getByRole('button', {name: 'Edit Owned region'}).click();
    await expect(page.getByText('Renamed region', {exact: true})).toBeVisible();
    await expect(callback).toHaveAttribute('data-submitted-width', '160');
});

test('a previously opened resource waits for consent after a manual resource change', async ({page}) => {
    await page.goto('/tests/fixtures/scalebar.html?annotations');
    const load = page.getByRole('button', {name: 'Load data'});
    await load.click();
    await expect(page.getByRole('button', {name: 'Zoom in'})).toBeVisible();

    await page.getByRole('button', {name: 'Replace image'}).click();
    await expect(load).toBeVisible();
    await page.getByRole('button', {name: 'Restore original image'}).click();
    await expect(load).toBeVisible();
    await expect(page.locator('.openseadragon-container')).toHaveCount(0);
});
