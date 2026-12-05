# Demo data

Place downloaded source data in this folder. Demo examples will be generated from the files present here, using each filename without its extension as the asset name.

**Image (tiled)** examples live in `static/examples/dzi/`. Each calibrated slide uses the same asset name for its `.dzi` descriptor, `_files/` tile directory, and `.json` metadata file. The metadata records the scale in micrometres per original image pixel (`params.mpp`).

If you download prepared examples separately, keep their directory structure under `static/examples/`. Run `pnpm dev` and open **Zoomable** to select a slide.

## Tile volume

Place the original `5um_t_0_p_0_g_1.tiff` in `sampledata/tile/`. With Node.js 22.18
or later, generate the dataset from the project root and open the **Volume (tiled)** tab.

```sh
pnpm generate:tiles sampledata/tile/5um_t_0_p_0_g_1.tiff --out static/examples/tile/5um_t_0_p_0_g_1
pnpm dev
```

To reuse an existing export, copy its `dataset.json` and `volume/` into
`static/examples/tile/5um_t_0_p_0_g_1/`. The original scan is 3216 × 1714 × 309
voxels. Its TIFF occupies about 3.2 GB and its seven-level pyramid about 2.4 GB.
Both locations are ignored by Git.

The converter reads physical TIFF pages in order as Z and accepts matching unsigned
8-bit or 16-bit grayscale slices in TIFF or BigTIFF. It applies TIFF orientation and
uses TIFF X/Y resolution and ImageJ Z spacing for calibration. Supply
`--voxel-size-um X,Y,Z` to override all three axes in output order. It writes lossless
PNG chunks and a display range, including reversed contrast for white-is-zero data.
Choose a new output directory and allow extra disk space for temporary uncompressed levels.

Run `pnpm test:tiles` for the converter tests. The standard Playwright suite generates
a small volume. To also verify streaming on the original scan, run:

```sh
TILE_DATASET=static/examples/tile/5um_t_0_p_0_g_1 pnpm exec playwright test tests/tile-viewer.spec.ts
```
