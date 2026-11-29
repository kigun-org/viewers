# Demo data

Place downloaded source data in this folder. Demo examples will be generated from the files present here, using each filename without its extension as the asset name.

Zoomable examples live in `static/examples/dzi/`. Each calibrated slide uses the same asset name for its `.dzi` descriptor, `_files/` tile directory, and `.json` metadata file. The metadata records the scale in micrometres per original image pixel (`params.mpp`).

If you download prepared examples separately, keep their directory structure under `static/examples/`. Run `pnpm dev` and open **Zoomable** to select a slide.
