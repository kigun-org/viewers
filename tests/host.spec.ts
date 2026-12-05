import { expect, test } from '@playwright/test';

const MINIMAL_PDF = Buffer.from(
  '%PDF-1.1\n' +
    '1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n' +
    '2 0 obj<</Type/Pages/Count 1/Kids[3 0 R]>>endobj\n' +
    '3 0 obj<</Type/Page/MediaBox[0 0 200 200]/Parent 2 0 R>>endobj\n' +
    'xref\n0 4\n0000000000 65535 f \n0000000009 00000 n \n0000000058 00000 n \n0000000115 00000 n \n' +
    'trailer<</Size 4/Root 1 0 R>>\nstartxref\n190\n%%EOF\n',
);

test('Base, Zoomable, Volume, Model, DICOM, and PDF tabs mount their hosts', async ({
  page,
}) => {
  await page.goto('/');

  const demo = page.getByRole('navigation', { name: 'Demo categories' });
  const categories = demo.getByRole('group', { name: 'Viewers' });
  const loaders = demo.getByRole('group', { name: 'Loaders' });
  await expect(categories.getByRole('button')).toHaveText(['Base', 'Volume', 'Model', 'Volume (tiled)', 'Image (tiled)', 'Map']);
  await expect(loaders.getByRole('button')).toHaveText(['DICOM', 'PDF']);
  const base = categories.getByRole('button', { name: 'Base' });
  await expect(base).toHaveAttribute('aria-current', 'true');
  await expect(base).toHaveCSS('font-family', '"Noto Sans", sans-serif');
  const baseExamples = page.getByRole('navigation', { name: 'Base examples' });
  await expect(baseExamples.getByRole('button')).toHaveText(['Four-pane', 'Image (tiled)', 'Volume with loading', 'Loader', 'Error']);
  await expect(baseExamples.getByRole('button', { name: 'Four-pane' })).toHaveAttribute('aria-current', 'true');
  await expect(page.locator('four-pane-viewer')).toHaveCount(1);
  const baseViewer = page.getByRole('group', { name: 'Four-pane viewer' });
  await expect(baseViewer.getByRole('heading')).toHaveText(['3D', 'Axial', 'Coronal', 'Sagittal']);
  await baseExamples.getByRole('button', { name: 'Image (tiled)' }).click();
  await expect(baseExamples.getByRole('button', { name: 'Image (tiled)' })).toHaveAttribute('aria-current', 'true');
  await expect(page.locator('four-pane-viewer')).toHaveCount(1);
  await expect(page.getByRole('group', { name: 'Zoomable viewer', exact: true })).toBeVisible();

  const volumeTab = categories.getByRole('button', { name: 'Volume', exact: true });
  const volumeSamples = page.getByRole('navigation', { name: 'Volume examples' });
  await volumeTab.click();
  await expect(page.locator('four-pane-viewer')).toHaveCount(0);
  await expect(volumeSamples.getByRole('button', { name: 'model_stl' })).toHaveAttribute('aria-current', 'true');
  await expect(page.locator('.viewer-host .viewer')).toBeVisible();
  await expect(page.locator('.viewer-host .viewer')).toHaveCSS('font-family', '"Noto Sans", sans-serif');
  await volumeSamples.getByRole('button', { name: 'err_2_volumes' }).click();
  await expect(page.getByText('Multiple volumes are not supported.', { exact: false })).toBeVisible();

  await categories.getByRole('button', { name: 'Model' }).click();
  await expect(page.locator('model-viewer')).toBeVisible({ timeout: 15_000 });
  await expect(volumeSamples).toHaveCount(0);
  await volumeTab.click();
  await expect(volumeSamples.getByRole('button', { name: 'model_stl' })).toHaveAttribute('aria-current', 'true');

  const zoomableTab = categories.getByRole('button', { name: 'Image (tiled)' });
  const slides = page.getByRole('navigation', { name: 'Image (tiled) examples' });
  await zoomableTab.click();
  await expect(slides.getByRole('button', { name: 'Woman with a Parasol' })).toHaveAttribute('aria-current', 'true');
  await expect(page.getByRole('button', { name: 'Zoom in' })).toBeVisible();
  await page.route('**/M29_Lung.json', route => route.fulfill({ status: 404 }));
  await slides.getByRole('button', { name: 'M29 Lung' }).click();
  await expect(slides.getByRole('button', { name: 'M29 Lung' })).toHaveAttribute('aria-current', 'true');
  await expect(page.getByRole('alert')).toContainText('Could not load M29_Lung.json');
  await slides.getByRole('button', { name: 'Woman with a Parasol' }).click();
  await expect(page.getByRole('button', { name: 'Zoom in' })).toBeVisible();

  await loaders.getByRole('button', { name: 'DICOM' }).click();
  await expect(page.locator('input[type=file][webkitdirectory]')).toBeVisible();

  await loaders.getByRole('button', { name: 'PDF' }).click();
  const pdfInput = page.locator('input[type=file]:not([webkitdirectory])');
  await expect(pdfInput).toBeVisible();
  await pdfInput.setInputFiles({
    name: 'tiny.pdf',
    mimeType: 'application/pdf',
    buffer: MINIMAL_PDF,
  });
  await expect(page.getByRole('button', { name: 'Upload original PDF' })).toBeVisible({
    timeout: 20_000,
  });

  await page.getByRole('button', { name: 'Base' }).click();
  await expect(baseExamples.getByRole('button', { name: 'Four-pane' })).toHaveAttribute('aria-current', 'true');
  await expect(baseViewer.getByRole('region', { name: 'Axial' }).getByRole('button', { name: 'Maximize' })).toBeVisible();
});

test('example navigation uses the full category width and matching spacing on desktop and mobile', async ({ page }) => {
  await page.goto('/');
  const categories = page.getByRole('navigation', { name: 'Demo categories' });
  const examples = page.getByRole('navigation', { name: 'Volume examples' });
  await categories.getByRole('button', { name: 'Volume', exact: true }).click();

  for (const width of [1280, 375]) {
    await page.setViewportSize({ width, height: 800 });
    const top = await categories.boundingBox();
    const sub = await examples.boundingBox();
    const viewer = await page.locator('.demo-viewer').boundingBox();
    expect(sub!.x).toBe(top!.x);
    expect(sub!.width).toBe(top!.width);
    expect(sub!.y).toBeGreaterThan(top!.y + top!.height);
    expect(viewer!.y - (sub!.y + sub!.height)).toBeCloseTo(sub!.y - (top!.y + top!.height));
    await expect(examples).toHaveCSS('gap', await categories.evaluate(nav => getComputedStyle(nav).gap));
    expect(await examples.evaluate(nav => nav.scrollWidth <= nav.clientWidth)).toBe(true);
  }
});

test('demo viewer frames use their layout ratio within 75% of the viewport height', async ({ page }) => {
  await page.route('**/examples/models/lower.stl', route => route.fulfill({ path: 'tests/fixtures/triangle.stl' }));
  await page.route('**/examples/tile/**/dataset.json', route => route.fulfill({ status: 404 }));
  await page.route('https://tiles.openfreemap.org/**', route => route.fulfill({ json: { version: 8, sources: {}, layers: [] } }));
  await page.goto('/');
  const categories = page.getByRole('group', { name: 'Viewers', exact: true });
  for (const [name, selector] of [
    ['Base', 'four-pane-viewer .viewer'],
    ['Volume', '.viewer-host .viewer'],
    ['Image (tiled)', '.viewer-host .viewer'],
    ['Model', '.viewer-host .viewer'],
    ['Volume (tiled)', '.viewer-host .viewer'],
    ['Map', '.maplibregl-map'],
  ]) {
    await categories.getByRole('button', { name, exact: true }).click();
    const viewer = page.locator(selector).first();
    await expect(viewer).toBeVisible();
    for (const viewport of [{width: 1440, height: 900}, {width: 375, height: 812}, {width: 844, height: 360}]) {
      await page.setViewportSize(viewport);
      const frame = page.locator('.demo-viewer');
      const ratio = name === 'Base' && viewport.width <= 1024 ? 4 / 6 : 4 / 3;
      await expect.poll(() => frame.evaluate(el => el.clientWidth / el.clientHeight)).toBeCloseTo(ratio, 1);
      const bounds = await frame.boundingBox();
      const parentWidth = await frame.evaluate(el => el.parentElement!.getBoundingClientRect().width);
      expect(bounds!.width / bounds!.height).toBeCloseTo(ratio, 2);
      expect(bounds!.height).toBeCloseTo(Math.min(viewport.height * 0.75, parentWidth * 0.9 / ratio), 1);
      await expect.poll(async () => Math.abs((await viewer.boundingBox())!.height - bounds!.height), {message: name}).toBeLessThan(1);
      await expect.poll(async () => Math.abs((await viewer.boundingBox())!.width - bounds!.width), {message: name}).toBeLessThan(1);
    }
  }
});
