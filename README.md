# 3D viewer

A web-based 3D viewer with specialized functionality for medical imaging data.
DICOM volumes and STL files are supported.

Based on VTK (vtk.js and itk-wasm), will eventually support all formats itk-wasm supports.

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

## Building the components library

```
pnpm build
```

Copy the contents of the `dist` directory to your project.

## Using the viewer

```html
<link rel="stylesheet" href="viewers.css" />

...

<div id="viewer"></div>

<script type="module">
    import Viewer from '.../Viewer.js';
    const viewerElement = document.getElementById("viewer")
    
    const resourceExample = [
        {
            id: 42, // a unique ID
            caption: "Model", // a description of the model
            params: '{ "color": [ 0.8, 0.8, 1.0 ], "opacity": 1.0 }', // display color and opacity
            type: "MODEL", // MODEL for STL files
            url: 'data/sample.stl' // the URL of the model
        }
    ]
    
    function saveScreenshot(imageBlob) {
        // process the Blob containing a PNG image
    }
    
    new Viewer({
        target: viewerElement,
        props: {
            resources: resourceExample, // A list of resources to load (see example above)
            screenshotCallback: saveScreenshot // A function that is called with the screenshot image as an argument (optional)
        }
    })
</script>
```

## License

Licensed under AGPL-3.0-only. See [LICENSE](LICENSE).
