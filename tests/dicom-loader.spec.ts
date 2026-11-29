import {expect, test} from '@playwright/test'
import {gunzipSync} from 'node:zlib'
import {seriesUID, slice} from './fixtures/dicom'

const fixture = '/tests/fixtures/dicom.html'
const first = slice('first.dcm')
const second = slice('second.dcm', {z: 1, value: 120})
const expectedScalars = [-3, -2, -1, 0, 120, 121, 122, 123]
const unrelated = {name: 'notes.txt', mimeType: 'text/plain', buffer: Buffer.from('Not an image')}

test.beforeEach(async ({page}) => {
    page.on('pageerror', error => { throw error })
})

test('auto-loads a series, sorts the slices and reports only incomplete DICOM files', async ({page}) => {
    await page.goto(fixture)
    await page.getByLabel('DICOM files').setInputFiles([second, unrelated, slice('incomplete.dcm', {series: null}), first])
    await expect(page.getByText('Found 3 DICOM files.')).toBeVisible()
    await expect(page.getByText(/Skipped 1 file missing a Study or Series Instance UID/)).toBeVisible()
    await expect(page.locator('#complete')).toHaveText(JSON.stringify({dimensions: [2, 2, 2], scalars: expectedScalars}))
    await page.getByRole('button', {name: 'Upload image'}).click()
    await expect(page.locator('#uploaded')).toHaveText('Same image')
    await expect(page.getByText('Upload complete.')).toBeVisible()
})

test('chooses one series even with absent patient name, date and description', async ({page}) => {
    await page.goto(fixture)
    const other = slice('other.dcm', {series: seriesUID + '.2', value: 999, description: 'Other series'})
    await page.getByLabel('DICOM files').setInputFiles([second, other, first])
    await expect(page.getByText('Select image series to load:')).toBeVisible()
    await expect(page.locator('#complete')).toBeEmpty()
    await page.getByRole('button', {name: 'ID: ' + seriesUID + ' 2 images'}).press('Enter')
    await expect(page.locator('#complete')).toHaveText(JSON.stringify({dimensions: [2, 2, 2], scalars: expectedScalars}))
})

test('returns compressed signed-16-bit NRRD and reports a rejected upload', async ({page}) => {
    await page.goto(fixture + '?nrrd&reject')
    await page.getByLabel('DICOM files').setInputFiles([first, second])
    await expect(page.getByText('Done.', {exact: true})).toBeVisible()
    const bytes = Buffer.from(JSON.parse(await page.locator('#complete').innerText()))
    const end = bytes.indexOf('\n\n')
    expect(end).toBeGreaterThan(0)
    const header = bytes.toString('ascii', 0, end)
    expect(header).toMatch(/^NRRD000\d/)
    expect(header).toMatch(/^sizes: 2 2 2$/m)
    expect(header).toMatch(/^type: (?:short|signed short|int16|int16_t)$/m)
    expect(header).toMatch(/^encoding: gzip$/m)
    const data = gunzipSync(bytes.subarray(end + 2))
    expect(data.byteLength).toBe(expectedScalars.length * 2)
    const values = expectedScalars.map((_, i) => header.includes('endian: little') ? data.readInt16LE(i * 2) : data.readInt16BE(i * 2))
    expect(values).toEqual(expectedScalars)
    await page.getByRole('button', {name: 'Upload image'}).click()
    await expect(page.locator('#uploaded')).toHaveText('Same image')
    await expect(page.getByText('Error uploading file.')).toBeVisible()
    await expect(page.getByText('Upload complete.')).toHaveCount(0)
})

test('uploads NRRD with Portfolio’s upload-only props and tears down', async ({page}) => {
    await page.goto(fixture + '?nrrd&uploadOnly')
    await page.getByLabel('DICOM files').setInputFiles([first, second])
    await page.getByRole('button', {name: 'Upload image'}).click()
    await expect(page.locator('#uploaded')).toHaveText('NRRD')
    await expect(page.getByText('Upload complete.')).toBeVisible()
    await page.getByRole('button', {name: 'Unmount'}).click()
    await expect(page.locator('main')).toBeEmpty()
})

test('reports missing or blank identifiers and skips decoding when none qualify', async ({page}) => {
    await page.goto(fixture)
    await page.getByLabel('DICOM files').setInputFiles([slice('missing.dcm', {study: null}), slice('blank.dcm', {series: '  '})])
    await expect(page.getByText('ERROR: Skipped 2 files missing a Study or Series Instance UID.')).toBeVisible()
    await expect(page.getByRole('button', {name: 'Upload image'})).toHaveCount(0)
    await expect(page.locator('#complete')).toBeEmpty()
})

test('an unrelated directory reports no DICOM files', async ({page}) => {
    await page.goto(fixture)
    await page.getByLabel('DICOM files').setInputFiles([unrelated])
    await expect(page.getByText('ERROR: No DICOM files found.')).toBeVisible()
})

test('an unreadable image series reports a decode error without publishing an image', async ({page}) => {
    await page.goto(fixture)
    // Scan the real tags, then give the real series decoder unreadable bytes.
    await page.evaluate(() => {
        const read = File.prototype.arrayBuffer
        let reads = 0
        File.prototype.arrayBuffer = function () {
            return ++reads === 1 ? read.call(this) : Promise.resolve(new ArrayBuffer(16))
        }
    })
    await page.getByLabel('DICOM files').setInputFiles([first])
    await expect(page.getByText(/ERROR: Could not load image series/)).toBeVisible()
    await expect(page.locator('#complete')).toBeEmpty()
    await expect(page.getByRole('button', {name: 'Upload image'})).toHaveCount(0)
})

test('destroying the loader during decode suppresses completion', async ({page}) => {
    await page.goto(fixture)
    await page.evaluate(() => {
        const send = Worker.prototype.postMessage
        const terminate = Worker.prototype.terminate
        let decoder: Worker | undefined
        Worker.prototype.postMessage = function (...args) {
            Reflect.apply(send, this, args)
            if (!decoder && document.querySelector('main')?.textContent?.includes('Loading images')) {
                // The series request is in flight. Close the host before it can receive the reply.
                decoder = this
                document.querySelector<HTMLButtonElement>('#unmount')!.click()
            }
        }
        Worker.prototype.terminate = function () {
            terminate.call(this)
            if (this === decoder) document.body.dataset.workerReleased = 'true'
        }
    })
    await page.getByLabel('DICOM files').setInputFiles([first])
    await expect(page.locator('body')).toHaveAttribute('data-worker-released', 'true')
    await expect(page.locator('main')).toBeEmpty()
    await expect(page.locator('#complete')).toBeEmpty()
})
