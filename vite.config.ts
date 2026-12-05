import {svelte} from '@sveltejs/vite-plugin-svelte';
import {resolve} from 'path';
import {defineConfig, mergeConfig} from 'vite';
import {tileConfig} from './vite.tiles.ts';
import {viteStaticCopy} from 'vite-plugin-static-copy'

export default defineConfig(mergeConfig(tileConfig, {
    publicDir: 'static',
    optimizeDeps: {
        exclude: ['itk-wasm', '@itk-wasm/mesh-io', '@itk-wasm/image-io', '@itk-wasm/dicom']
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
                    src: 'node_modules/@itk-wasm/image-io/dist/pipelines/nrrd-{read,write}-*.{js,wasm,wasm.zst}',
                    dest: 'pipelines',
                    rename: {stripBase: 5}
                },
                {
                    src: 'node_modules/@itk-wasm/image-io/dist/pipelines/tiff-read-*.{js,wasm,wasm.zst}',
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
        svelte({emitCss: false})
    ]
}));
