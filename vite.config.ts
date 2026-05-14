import {sveltekit} from '@sveltejs/kit/vite';
import {defineConfig} from 'vite';
import {viteStaticCopy} from 'vite-plugin-static-copy'

export default defineConfig({
    optimizeDeps: {
        exclude: ['itk-wasm', '@itk-wasm/mesh-io', '@itk-wasm/image-io', '@itk-wasm/dicom']
    },
    plugins: [
        viteStaticCopy({
            targets: [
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
        sveltekit()
    ]
});
