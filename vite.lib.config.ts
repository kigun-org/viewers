import {svelte} from '@sveltejs/vite-plugin-svelte';
import {resolve} from 'path';
import {defineConfig, mergeConfig, type UserConfig} from 'vite';
import {tileConfig} from './vite.tiles.ts';
import {viteStaticCopy} from 'vite-plugin-static-copy'

let entries = [
    resolve(import.meta.dirname, 'src/lib/Model.svelte'),
    resolve(import.meta.dirname, 'src/lib/Zoomable.svelte'),

    resolve(import.meta.dirname, 'src/lib/VolumeViewer.svelte'),
    resolve(import.meta.dirname, 'src/lib/TileViewer.svelte'),
    // resolve(import.meta.dirname, 'src/lib/MapViewer.svelte'),
    resolve(import.meta.dirname, 'src/lib/loaders/dicom/DICOMLoader.svelte'),
    resolve(import.meta.dirname, 'src/lib/loaders/pdf/PDFLoader.svelte'),
]
let cssFileName = "viewers"

const customArgIndex = process.argv.indexOf('--')
if (customArgIndex > 0 && process.argv.length >= customArgIndex) {
    const entry = process.argv.splice(customArgIndex + 1)
    entries = [
        resolve(import.meta.dirname, `src/lib/${entry}.svelte`)
    ]
    cssFileName = entry[0]
}

export default defineConfig(({ mode }) => mergeConfig(tileConfig, {
    base: '/static/js/viewers/',
    publicDir: false,
    optimizeDeps: {
        exclude: ['itk-wasm', '@itk-wasm/mesh-io', '@itk-wasm/image-io', '@itk-wasm/dicom'],
    },
    resolve: {
        alias: {
            $lib: resolve(import.meta.dirname, 'src/lib'),
            events: 'events/', // vtk.js's XML reader imports Node's EventEmitter.
        }
    },
    plugins: [
        viteStaticCopy({
            targets: [
                {
                    src: 'node_modules/neuroglancer/LICENSE',
                    dest: 'licenses',
                    rename: {stripBase: true, name: 'Neuroglancer.txt'}
                },
                {
                    src: 'node_modules/@fontsource/noto-sans/LICENSE',
                    dest: 'licenses',
                    rename: {stripBase: true, name: 'Noto-Sans.txt'}
                },
                {
                    src: 'node_modules/@itk-wasm/image-io/dist/pipelines/nrrd-read-*.{js,wasm,wasm.zst}',
                    dest: 'pipelines',
                    rename: {stripBase: 5}
                },
                {
                    src: 'node_modules/@itk-wasm/image-io/dist/pipelines/tiff-read-*.{js,wasm,wasm.zst}',
                    dest: 'pipelines',
                    rename: {stripBase: 5}
                },
                {
                    src: 'node_modules/@itk-wasm/image-io/dist/pipelines/nrrd-write-*.{js,wasm,wasm.zst}',
                    dest: 'pipelines',
                    rename: {stripBase: 5}
                },
                {
                    src: 'node_modules/@itk-wasm/dicom/dist/pipelines/read-dicom-tags.{js,wasm,wasm.zst}',
                    dest: 'pipelines',
                    rename: {stripBase: 5}
                },
                {
                    src: 'node_modules/@itk-wasm/dicom/dist/pipelines/read-image-dicom-*.{js,wasm,wasm.zst}',
                    dest: 'pipelines',
                    rename: {stripBase: 5}
                },
                {
                    src: 'static/extra/**',
                    dest: 'extra',
                    rename: {stripBase: 2}
                }
            ],
        }),
        svelte({
            emitCss: false,
        })
    ],
    define: {
        // To prevent Annotorious from throwing 'process not defined' error,
        // see https://github.com/annotorious/annotorious/issues/599
        'process.env.NODE_ENV': JSON.stringify(
            mode === 'production' ? 'production' : 'development',
        ),
    },
    build: {
        cssCodeSplit: false,
        lib: {
            entry: entries,
            formats: ['es'],
            fileName: (_, entryAlias) => `${entryAlias}.js`,
            cssFileName: cssFileName
        }
    }
} satisfies UserConfig));
