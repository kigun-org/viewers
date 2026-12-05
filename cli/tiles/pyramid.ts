import { mkdir, open, unlink, writeFile } from 'node:fs/promises';
import type { FileHandle } from 'node:fs/promises';
import { join } from 'node:path';
import { PNG } from 'pngjs';
import type { BitDepth, Triple, Volume } from '../../src/lib/tile/dataset.ts';

const CHUNK = 64;

async function readAt(file: FileHandle, buffer: Buffer, position: number) {
  let done = 0;
  while (done < buffer.length) {
    const { bytesRead } = await file.read(buffer, done, buffer.length - done, position + done);
    if (bytesRead === 0) throw new Error('Unexpected end of temporary voxel data.');
    done += bytesRead;
  }
}

async function writeChunks(raw: FileHandle, directory: string, [width, height, depth]: Triple, bits: BitDepth) {
  const bytes = bits / 8;
  await mkdir(directory);
  for (let z = 0; z < depth; z += CHUNK) {
    const nz = Math.min(CHUNK, depth - z);
    for (let y = 0; y < height; y += CHUNK) {
      const ny = Math.min(CHUNK, height - y);
      const bandLength = ny * width * bytes;
      // Read one band across X, then split it into individual XYZ chunks.
      const band = Buffer.allocUnsafe(bandLength * nz);
      for (let dz = 0; dz < nz; dz++) {
        await readAt(raw, band.subarray(dz * bandLength, (dz + 1) * bandLength), ((z + dz) * height + y) * width * bytes);
      }
      for (let x = 0; x < width; x += CHUNK) {
        const nx = Math.min(CHUNK, width - x);
        const rowLength = nx * bytes;
        // pngjs reads 16-bit input via the backing buffer, which must start at offset zero.
        const pixels = Buffer.allocUnsafeSlow(rowLength * ny * nz);
        for (let row = 0; row < ny * nz; row++) {
          const start = (row * width + x) * bytes;
          band.copy(pixels, row * rowLength, start, start + rowLength);
        }
        const encoded = PNG.sync.write({ width: nx, height: ny * nz, data: pixels } as PNG, {
          colorType: 0, inputColorType: 0, bitDepth: bits, filterType: 1, deflateLevel: 2, deflateStrategy: 0
        });
        await writeFile(join(directory, `${x}-${x + nx}_${y}-${y + ny}_${z}-${z + nz}`), encoded);
      }
    }
  }
}

async function downsample(raw: FileHandle, output: string, size: Triple, factors: Triple, bits: BitDepth) {
  const [width, height, depth] = size;
  const [fx, fy, fz] = factors;
  const outWidth = Math.ceil(width / fx);
  const outHeight = Math.ceil(height / fy);
  const ArrayType = bits === 16 ? Uint16Array : Uint8Array;
  const planes = new ArrayType(width * height * fz);
  const buffer = Buffer.from(planes.buffer);
  const outputPlane = new ArrayType(outWidth * outHeight);
  const dest = await open(output, 'wx');
  try {
    for (let z = 0; z < depth; z += fz) {
      const nz = Math.min(fz, depth - z);
      await readAt(raw, buffer.subarray(0, nz * width * height * bits / 8), z * width * height * bits / 8);
      for (let y = 0; y < height; y += fy) {
        const ny = Math.min(fy, height - y);
        for (let x = 0; x < width; x += fx) {
          const nx = Math.min(fx, width - x);
          let sum = 0;
          for (let dz = 0; dz < nz; dz++) {
            for (let dy = 0; dy < ny; dy++) {
              const row = (dz * height + y + dy) * width + x;
              for (let dx = 0; dx < nx; dx++) sum += planes[row + dx];
            }
          }
          outputPlane[(y / fy) * outWidth + x / fx] = Math.round(sum / (nx * ny * nz));
        }
      }
      await dest.writeFile(Buffer.from(outputPlane.buffer));
    }
  } finally {
    await dest.close();
  }
}

export async function writePyramid(volume: Volume, directory: string, scratch: string) {
  await mkdir(directory);
  const scales = [];
  let { size, resolution } = volume;
  let current = join(scratch, '0.raw');
  for (let level = 0; ; level++) {
    const key = String(level);
    console.log(`Writing scale ${level} (${size.join(' × ')}).`);
    const file = await open(current, 'r');
    const next = join(scratch, `${level + 1}.raw`);
    try {
      await writeChunks(file, join(directory, key), size, volume.bits);
      scales.push({ key, size, resolution, voxel_offset: [0, 0, 0], chunk_sizes: [[CHUNK, CHUNK, CHUNK]], encoding: 'png' });
      if (size.every(n => n <= CHUNK)) break;
      const finest = Math.min(...resolution.filter((_, i) => size[i] > 1));
      const factors = resolution.map((spacing, i) => size[i] > 1 && spacing <= finest * Math.SQRT2 ? 2 : 1) as Triple;
      await downsample(file, next, size, factors, volume.bits);
      size = size.map((n, i) => Math.ceil(n / factors[i])) as Triple;
      resolution = resolution.map((n, i) => n * factors[i]) as Triple;
    } finally {
      await file.close();
      await unlink(current);
    }
    current = next;
  }
  const info = { '@type': 'neuroglancer_multiscale_volume', type: 'image', data_type: `uint${volume.bits}`, num_channels: 1, scales };
  await writeFile(join(directory, 'info'), JSON.stringify(info, null, 2) + '\n');
}
