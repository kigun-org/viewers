import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mkdtemp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { PNG } from 'pngjs';
import { generate } from './generate.ts';
import { decodeTiff } from './tiff.ts';
import type { Triple } from '../../src/lib/tile/dataset.ts';
import { writePyramid } from './pyramid.ts';
import { stack, value } from '../../tests/fixtures/tileStack.ts';

for (const bits of [8, 16] as const) {
  test(`${bits}-bit TIFF pyramid preserves every voxel and clipped edge`, async t => {
    const folder = await mkdtemp(join(tmpdir(), 'volume-test-'));
    t.after(() => rm(folder, { recursive: true, force: true }));
    const size: Triple = [67, 65, 3];
    const source = join(folder, 'stack.tif');
    await writeFile(source, stack(size, bits, bits === 16, bits === 8));
    const zSpacing = bits === 8 ? 250 : 5000;
    const volume = await decodeTiff(source, join(folder, '0.raw'), bits === 8 ? undefined : [250, 250, zSpacing]);
    assert.deepEqual(volume.size, size);
    assert.equal(volume.bits, bits);
    assert.deepEqual(volume.resolution, [250, 250, zSpacing]);
    const dir = join(folder, 'volume');
    await writePyramid(volume, dir, folder);
    const info = JSON.parse(await readFile(join(dir, 'info'), 'utf8'));
    assert.equal(info.data_type, `uint${bits}`);
    assert.deepEqual(info.scales.map((scale: { size: Triple }) => scale.size), [size, [34, 33, bits === 8 ? 2 : 3]]);
    assert.deepEqual(info.scales[1].resolution, [500, 500, bits === 8 ? 500 : 5000]);
    for (const scale of info.scales) {
      const files = await readdir(join(dir, scale.key));
      const factor = scale.key === '0' ? 1 : 2;
      const zFactor = bits === 8 ? factor : 1;
      let checked = 0;
      for (const name of files) {
        const [x0, x1, y0, y1, z0, z1] = name.split(/[_-]/).map(Number);
        const png = PNG.sync.read(await readFile(join(dir, scale.key, name)), { skipRescale: true });
        assert.equal(png.depth, bits);
        assert.equal(png.width, x1 - x0);
        assert.equal(png.height, (y1 - y0) * (z1 - z0));
        let i = 0;
        for (let z = z0; z < z1; z++) for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
          const neighbors = [];
          for (let dz = 0; dz < zFactor && z * zFactor + dz < size[2]; dz++)
            for (let dy = 0; dy < factor && y * factor + dy < size[1]; dy++)
              for (let dx = 0; dx < factor && x * factor + dx < size[0]; dx++)
                neighbors.push(value(x * factor + dx, y * factor + dy, z * zFactor + dz, bits));
          const expected = Math.round(neighbors.reduce((a, b) => a + b) / neighbors.length);
          assert.equal(png.data[4 * i++], expected);
          checked++;
        }
      }
      assert.equal(checked, scale.size.reduce((a: number, b: number) => a * b));
    }
  });
}

test('failed conversions clean up and preserve existing exports', async t => {
  const folder = await mkdtemp(join(tmpdir(), 'volume-failure-'));
  t.after(() => rm(folder, { recursive: true, force: true }));
  const source = join(folder, 'stack.tif');
  const out = join(folder, 'out');
  await writeFile(source, stack([3, 3, 3], 16));
  await assert.rejects(generate(source, out), /voxel calibration/);
  await assert.rejects(generate(source, out, '0,1,2'), /positive numbers/);
  assert.deepEqual(await readdir(folder), ['stack.tif']);
  await mkdir(out); await writeFile(join(out, 'keep'), 'previous');
  await assert.rejects(generate(source, out, '1,1,1'), /already exists/);
  assert.equal(await readFile(join(out, 'keep'), 'utf8'), 'previous');
});
