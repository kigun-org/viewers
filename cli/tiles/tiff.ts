import { open } from 'node:fs/promises';
import { fromFile } from 'geotiff';
import type { GeoTIFFImage } from 'geotiff';

import type { Triple, Volume } from '../../src/lib/tile/dataset.ts';

type Pixels = Uint8Array | Uint16Array;

function imageJFields(description: string) {
  return Object.fromEntries(description.replaceAll('\0', '').split(/\r?\n/).map(line => {
    const separator = line.indexOf('=');
    return [line.slice(0, separator).trim(), line.slice(separator + 1).trim()];
  }));
}

async function voxelSpacing(image: GeoTIFFImage, fields: Record<string, string>, transpose: boolean): Promise<Triple> {
  const directory = image.fileDirectory;
  const units: Record<string, number> = { nm: 1, um: 1e3, 'µm': 1e3, 'μm': 1e3, micron: 1e3, microns: 1e3, mm: 1e6, cm: 1e7, inch: 25.4e6 };
  // ImageJ may write Unicode units as literal backslash-u escapes in its TIFF description.
  const imageUnit = units[fields.unit?.replace(/\\u([\da-f]{4})/gi, (_, hex: string) =>
    String.fromCharCode(Number.parseInt(hex, 16))).toLowerCase()];
  const unit = await directory.loadValue('ResolutionUnit');
  const xyUnit = unit === 3 ? 1e7 : unit === 2 ? 25.4e6 : imageUnit;
  async function spacing(tag: 'XResolution' | 'YResolution') {
    // geotiff exposes TIFF RATIONAL values as [numerator, denominator].
    const ratio: unknown = await directory.loadValue(tag);
    if (typeof ratio === 'number') return xyUnit / ratio;
    return ratio instanceof Uint32Array || Array.isArray(ratio) ? xyUnit * ratio[1] / ratio[0] : NaN;
  }
  const x = await spacing('XResolution');
  const y = await spacing('YResolution');
  const z = Number(fields.spacing) * imageUnit;
  const result: Triple = transpose ? [y, x, z] : [x, y, z];
  if (!result.every(v => Number.isFinite(v) && v > 0)) {
    throw new Error('Incomplete voxel calibration. Supply --voxel-size-um X,Y,Z in output axis order.');
  }
  return result;
}

// TIFF orientation describes the stored row/column directions. The output always uses top-left rows.
function orient(pixels: Pixels, width: number, height: number, orientation: number) {
  if (orientation === 1) return pixels;
  const output = pixels instanceof Uint16Array ? new Uint16Array(pixels.length) : new Uint8Array(pixels.length);
  const transposed = orientation >= 5;
  const outWidth = transposed ? height : width;
  const flipX = [2, 3, 6, 7].includes(orientation);
  const flipY = [3, 4, 7, 8].includes(orientation);
  const step = transposed ? (flipY ? -outWidth : outWidth) : (flipX ? -1 : 1);
  for (let y = 0; y < height; y++) {
    const startX = transposed ? (flipX ? height - 1 - y : y) : (flipX ? width - 1 : 0);
    const startY = transposed ? (flipY ? width - 1 : 0) : (flipY ? height - 1 - y : y);
    let target = startY * outWidth + startX;
    for (let x = 0; x < width; x++, target += step) output[target] = pixels[y * width + x];
  }
  return output;
}

function displayRange(histogram: Float64Array, total: number): [number, number] {
  function percentile(fraction: number) {
    const index = Math.floor((total - 1) * fraction);
    let cumulative = 0;
    for (let i = 0; i < histogram.length; i++) {
      cumulative += histogram[i];
      if (cumulative > index) return i;
    }
    return histogram.length - 1;
  }
  let low = percentile(0.01);
  let high = percentile(0.995);
  if (low === high) [low, high] = [percentile(0), percentile(1)];
  if (low === high) return [Math.max(0, low - 1), Math.min(histogram.length - 1, high + 1)];
  return [low, high];
}

export async function decodeTiff(input: string, scratch: string, voxelNm?: Triple): Promise<Volume> {
  const tiff = await fromFile(input);
  try {
    const first = await tiff.getImage();
    const depth = await tiff.getImageCount();
    const width = first.getWidth();
    const height = first.getHeight();
    const bits = first.getBitsPerSample();
    if (bits !== 8 && bits !== 16) throw new Error('Expected unsigned 8-bit or 16-bit grayscale TIFF pages.');
    const fields = imageJFields(String(await first.fileDirectory.loadValue('ImageDescription') ?? ''));
    const declared = Number(fields.images);
    if (declared && declared !== depth) {
      console.warn(`ImageJ declares ${declared} planes (${fields.channels ?? 1} channels, ${fields.slices ?? '?'} slices). Using ${depth} physical TIFF pages in file order as Z.`);
    } else if (Number(fields.channels) > 1 || Number(fields.frames) > 1) {
      throw new Error('This ImageJ stack contains multiple channels or frames. Export one grayscale 3D volume per TIFF.');
    }
    const orientation = await first.fileDirectory.loadValue('Orientation') ?? 1;
    const photometric = first.fileDirectory.getValue('PhotometricInterpretation');
    const transpose = orientation >= 5;
    const size: Triple = transpose ? [height, width, depth] : [width, height, depth];
    const resolution = voxelNm ?? await voxelSpacing(first, fields, transpose);
    const histogram = new Float64Array(2 ** bits);
    console.log(`Decoding ${size.join(' × ')} voxels at ${bits} bits.`);
    const raw = await open(scratch, 'wx');
    try {
      for (let z = 0; z < depth; z++) {
        const image = await tiff.getImage(z);
        const dir = image.fileDirectory;
        if (image.getWidth() !== width || image.getHeight() !== height || image.getBitsPerSample() !== bits
          || image.getSampleFormat() !== 1 || image.getSamplesPerPixel() !== 1
          || ![0, 1].includes(photometric ?? -1) || dir.getValue('PhotometricInterpretation') !== photometric
          || orientation < 1 || orientation > 8 || (await dir.loadValue('Orientation') ?? 1) !== orientation
          || ((dir.getValue('NewSubfileType') ?? 0) & 5) !== 0) {
          throw new Error(`Page ${z + 1} is incompatible. Expected matching unsigned grayscale slices.`);
        }
        const raster = await image.readRasters({ samples: [0], interleave: true });
        if (!(raster instanceof Uint8Array || raster instanceof Uint16Array)) throw new Error('Unexpected TIFF pixel type.');
        const pixels = orient(raster, width, height, orientation);
        for (let i = 0; i < pixels.length; i++) histogram[pixels[i]]++;
        await raw.writeFile(Buffer.from(pixels.buffer, pixels.byteOffset, pixels.byteLength));
        if ((z + 1) % 50 === 0) console.log(`Decoded ${z + 1}/${depth} pages.`);
      }
    } finally {
      await raw.close();
    }
    const range = displayRange(histogram, width * height * depth);
    if (photometric === 0) range.reverse();
    return { size, resolution, bits, range };
  } finally {
    await tiff.close();
  }
}
