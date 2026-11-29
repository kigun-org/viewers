import { expect, test } from '@playwright/test';

const MINIMAL_PDF = Buffer.from(
  '%PDF-1.1\n' +
    '1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n' +
    '2 0 obj<</Type/Pages/Count 1/Kids[3 0 R]>>endobj\n' +
    '3 0 obj<</Type/Page/MediaBox[0 0 200 200]/Parent 2 0 R>>endobj\n' +
    'xref\n0 4\n0000000000 65535 f \n0000000009 00000 n \n0000000058 00000 n \n0000000115 00000 n \n' +
    'trailer<</Size 4/Root 1 0 R>>\nstartxref\n190\n%%EOF\n',
);

test('Zoomable, Volume, Model, DICOM, and PDF tabs mount their hosts', async ({
  page,
}) => {
  await page.goto('/');

  await expect(page.getByRole('button', { name: 'Base' })).toHaveClass(/active/);
  await expect(page.locator('.viewers')).toHaveCount(0);

  await page.getByRole('button', { name: 'Volume' }).click();
  await page.getByRole('button', { name: 'model_stl' }).click();
  await expect(page.locator('.viewers')).toBeVisible();

  await page.getByRole('button', { name: 'Model' }).click();
  await expect(page.locator('model-viewer')).toBeVisible({ timeout: 15_000 });

  await page.getByRole('button', { name: 'Zoomable' }).click();
  await expect(page.getByRole('button', { name: 'M29 Lung' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'M25 Palatine tonsil' })).toBeVisible();
  await expect(page.locator('.viewers')).toHaveCount(0);
  await page.getByRole('button', { name: 'Woman with a Parasol' }).click();
  await expect(page.getByRole('button', { name: 'Zoom in' })).toBeVisible();
  await page.getByRole('button', { name: 'Zoomable' }).click();
  await expect(page.getByRole('button', { name: 'Woman with a Parasol' })).toBeVisible();
  await expect(page.locator('.viewers')).toHaveCount(0);

  await page.getByRole('button', { name: 'DICOM' }).click();
  await expect(page.locator('input[type=file][webkitdirectory]')).toBeVisible();

  await page.getByRole('button', { name: 'PDF' }).click();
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
});
