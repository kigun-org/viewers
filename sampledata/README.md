# Demo data

Download the sample data and static examples separately. Place them in these directories relative to the Viewers project root.

| Directory | Contents |
| --- | --- |
| `sampledata/` | Original slide scans, including `M29_Lung.svs` and `M25_Palatine_tonsil.ndpi`. |
| `static/examples/` | Browser-ready demo assets. Keep the downloaded directory structure so Vite can serve the files at `/examples/`. |

For each calibrated Zoomable slide, keep three items together under `static/examples/dzi/` — the `.dzi` descriptor, the matching `_files/` tile directory, and the `.json` file containing the resource URL and scanner calibration. For example, the lung slide uses `M29_Lung.dzi`, `M29_Lung_files/`, and `M29_Lung.json`. The `params.mpp` value is measured in micrometres per original image pixel.

Run `pnpm dev`, open **Zoomable**, and select a sample to view it. The demo reads the prepared assets in `static/examples/`. The original scans are only needed to regenerate the tiles.
