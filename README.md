# Viewers

Svelte components for volumes and meshes, tiled microscopy scans, zoomable images,
and 3D models. The demo groups the DICOM and PDF tools under **Loaders**.

## Installation

```
git clone https://github.com/kigun-org/3d-viewer/
cd 3d-viewer
npm install
```

## Local development version

To open the demo samples, download the example assets separately and follow the
[demo data README](sampledata/README.md).

```
pnpm install
pnpm dev
pnpm test
```

### Four-pane viewer demo

With `pnpm dev` running, open the **Base** tab in the [viewers demo](http://localhost:5173/).
It includes a four-pane volume preview, a zoomable image, a manually loaded volume, a loader demo, and a missing-input error. **Loader** simulates slow and medium downloads in parallel. As each file finishes, its row shows the final size and its meter becomes indeterminate until the preview opens. The previews use bundled images.
At viewport widths of 1024px or less, the volume previews show 3D above a slice. Use the slice dropdown to choose Axial, Coronal, or Sagittal.
On larger screens, choose **Maximize** beside a pane’s name. Use the View dropdown to switch planes and **Restore** to return to the grid.
The viewer uses Tailwind CSS 4 and daisyUI 5 inside its shadow root. Its built-in light and dark themes follow the system color preference.
The demo uses the boolean `autoload` attribute to fetch each preview automatically.
Omit it to show the **Load data** button. Assign an array of
`{type, name, url}` objects to its `resources` property. Missing files display an error.
The demo uses raster fixtures: a volume preview has four equal tiles in 3D, axial,
coronal and sagittal order. Production volume decoding stays in VolumeViewer.

### Tiled volume demo

The **Volume (tiled)** demo tab opens the original 16-bit microscopy scan as a streamed volume.
The three linked sections support slice sliders, pan and zoom. Right-click a
point to center the linked views. Rotate and zoom in the 3D pane, and use the global toolbar
to reset the camera. Contrast applies to all four panels. See the [tile sample setup](sampledata/README.md#tile-volume).

### Embedding a tiled volume

Load `viewers.css` and import the default export from `TileViewer.js` after building the
library. Give the host a width and height, or use the component's default 4:3 layout.

```js
import TileViewer from './dist/TileViewer.js';

const viewer = new TileViewer({
    target: document.getElementById('viewer'),
    props: {resources: [{type: 'VOLUME_TILED', url: '/scans/microscopy/dataset.json'}]},
});
```

Serve `dataset.json` beside its `volume/` directory over HTTP(S). The renderer resolves
chunks relative to the manifest, including after a redirect. Serve the built JavaScript
workers and WASM decoders with the library at its configured Vite base. Cross-origin
datasets must permit requests from the host page. Use `viewer.$set({resources})` to
replace a scan and `viewer.$destroy()` to unmount.

## Building the components library

```
pnpm build
```

Copy the contents of the `dist` directory to your project.

## Embedding a viewer

Build the library, load `viewers.css`, and import the component for the resource type.

| Component | Accepted resources |
| --- | --- |
| `VolumeViewer.js` | A scene with one or more `MODEL` or `VOLUME` entries, including at most one volume |
| `TileViewer.js` | One `VOLUME_TILED` manifest |
| `Zoomable.js` | One `IMAGE_TILED` image or DZI descriptor |
| `Model.js` | One `MODEL_GLTF` model |

Every viewer accepts a `resources` array. By default it shows **Load data**. Pass
`autoload: true` to start immediately. Replacing the displayed resources starts a new
load cycle under the same policy. Invalid input displays **Unable to initialize viewer**
and the cause.

```js
import VolumeViewer from './dist/VolumeViewer.js';

const viewer = new VolumeViewer({
    target: document.getElementById('viewer'),
    props: {
        resources: [{type: 'MODEL', url: '/scans/jaw.stl', params: {opacity: 0.8}}],
        onscreenshot: openImageEditor,
    },
});
```

Volume, Volume (tiled), Zoomable, and Model display **Save screenshot** when supplied with
`onscreenshot(image)`. The argument is a PNG Blob. The button waits for an asynchronous
handler to finish. Both volume viewers capture the currently visible panes in display order.
Use `viewer.$set({resources})` to replace the data and `viewer.$destroy()` on teardown.

### Annotations in Zoomable and Model

Set `resources[0].annotations` to display existing records. To load or edit annotations
through a backend, supply the relevant function props. Callbacks can return values or
promises. Reject a promise or throw an error to report a failure in **Annotations**.

| Prop | Contract |
| --- | --- |
| `onannotationload(resource, signal)` | Return the annotation array. Pass the signal to fetch to cancel pending reads when the viewer closes or the resource changes. |
| `onannotationcreate(resource, annotation)` | Return the saved record with the assigned ID and creator. |
| `onannotationupdate(resource, annotation)` | Return the saved record. |
| `onannotationdelete(resource, id)` | Complete once deletion succeeds. |

Use `annotationAccess: {mode: 'edit', userId}` for editors. In `'interact'` mode
users can add annotations and edit or delete their own. Omit editing callbacks for
read-only embeds. The host is responsible for persistence, request credentials, and
enforcing permissions on the server. Each renderer keeps its native geometry in
`selector`, including positions and normals for model pins.

### Updating Portfolio embeds

| Previous input | New input |
| --- | --- |
| `resource` on Tile, Zoomable, and Model | `resources: [resource]` |
| `TILED_VOLUME` resource type | `VOLUME_TILED` |
| `MODEL_AR` model resource type | `MODEL_GLTF` |
| `ZOOMABLE` slide resource type | `IMAGE_TILED` |
| `clickToLoad` on Volume | `autoload: !clickToLoad`; set `autoload: true` wherever an embed should open immediately |
| `screenshotCallback` | `onscreenshot` returning `void` or `Promise<void>` |
| `initialAnnotations` | `resources[0].annotations` |
| `annotationURL` | Host functions for loading, creating, updating, and deleting records |
| `annotationUser`, `annotationMode` | `annotationAccess: {userId, mode}` |

Deploy the updated Portfolio callers together with the new viewer bundles. Volume's
`mediaURL` and `startMaximized` and Model's decoder `baseURL` remain available.

## License

Licensed under AGPL-3.0-only. See [LICENSE](LICENSE).
