import {svelte} from '@sveltejs/vite-plugin-svelte';
import {resolve} from 'path';
import {defineConfig} from 'vite';
import {viteStaticCopy} from 'vite-plugin-static-copy'

let entries = [
    resolve(__dirname, 'src/lib/VolumeViewer.svelte'),
    resolve(__dirname, 'src/lib/ModelViewer.svelte'),
    resolve(__dirname, 'src/lib/SlideViewer.svelte'),
]

const customArgIndex = process.argv.indexOf('--')
if (customArgIndex > 0 && process.argv.length >= customArgIndex) {
    entries = [
        resolve(__dirname, `src/lib/${process.argv.splice(customArgIndex + 1)}.svelte`)
    ]
}

export default defineConfig({
    optimizeDeps: {
        exclude: ['itk-wasm', '@itk-wasm/mesh-io', '@itk-wasm/image-io', '@itk-wasm/dicom'],
    },
    plugins: [
        viteStaticCopy({
            targets: [
                {
                    src: 'node_modules/@itk-wasm/image-io/dist/pipelines/nrrd-read-*.{js,wasm,wasm.zst}',
                    dest: 'pipelines'
                },

                {
                    src: 'node_modules/@itk-wasm/dicom/dist/pipelines/read-dicom-tags.{js,wasm,wasm.zst}',
                    dest: 'pipelines'
                },
                {
                    src: 'node_modules/@itk-wasm/dicom/dist/pipelines/read-image-dicom-*.{js,wasm,wasm.zst}',
                    dest: 'pipelines'
                },
            ],
        }),
        svelte({
            emitCss: false,
        })
    ],
    publicDir: false,
    build: {
        emptyOutDir: entries.length > 1,
        rollupOptions: {
            external: [
                'bootstrap',
                'bootstrap-icons'
            ],
            output: {
                manualChunks: undefined
            }
        },
        lib: {
            entry: entries,
            formats: ['es'],
            fileName: (_, entryAlias) => `${entryAlias}.js`,
        }
    }
});
