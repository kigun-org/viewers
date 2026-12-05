import { chmod, lstat, mkdir, mkdtemp, rename, rm, writeFile } from 'node:fs/promises';
import { basename, dirname, extname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { decodeTiff } from './tiff.ts';
import type { Triple } from '../../src/lib/tile/dataset.ts';
import { writePyramid } from './pyramid.ts';

export async function generate(input: string, output: string, voxelSizeUm?: string) {
  let voxelNm: Triple | undefined;
  if (voxelSizeUm !== undefined) {
    const values = voxelSizeUm.split(',').map(v => Number(v) * 1000);
    if (values.length !== 3 || !values.every(v => Number.isFinite(v) && v > 0)) {
      throw new Error('--voxel-size-um expects three positive numbers, e.g. 0.67,0.67,5');
    }
    voxelNm = values as Triple;
  }
  const target = resolve(output);
  await mkdir(dirname(target), { recursive: true });
  const exists = await lstat(target).then(() => true, (err: NodeJS.ErrnoException) => {
    if (err.code === 'ENOENT') return false;
    throw err;
  });
  if (exists) throw new Error(`Output already exists: ${target}. Choose a new export directory.`);
  const stage = await mkdtemp(join(dirname(target), `.${basename(target)}-`));
  try {
    const scratch = join(stage, '.work');
    await mkdir(scratch);
    const volume = await decodeTiff(input, join(scratch, '0.raw'), voxelNm);
    await writePyramid(volume, join(stage, 'volume'), scratch);
    await rm(scratch, { recursive: true });
    const dataset = { name: basename(input, extname(input)), ...volume };
    await writeFile(join(stage, 'dataset.json'), JSON.stringify(dataset, null, 2) + '\n');
    await chmod(stage, 0o777 & ~process.umask());
    await rename(stage, target);
    console.log(`Exported ${target}`);
  } finally {
    await rm(stage, { recursive: true, force: true });
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  try {
    const { values, positionals } = parseArgs({ allowPositionals: true, options: {
      out: { type: 'string' }, 'voxel-size-um': { type: 'string' }, help: { type: 'boolean', short: 'h' }
    } });
    const usage = 'Usage: pnpm generate:tiles INPUT.tiff --out DIRECTORY [--voxel-size-um X,Y,Z]';
    if (values.help) console.log(usage);
    else if (positionals.length !== 1 || !values.out) throw new Error(usage);
    else await generate(positionals[0], values.out, values['voxel-size-um']);
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  }
}
