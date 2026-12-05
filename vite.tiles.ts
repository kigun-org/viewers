import { defaultClientConditions, type Plugin, type UserConfig } from 'vite';

// Vite recognizes new Worker(new URL(...)) only when the arguments have no
// intervening webpack magic comment. The chunk worker itself starts decoder workers.
function neuroglancerWorkers(): Plugin {
  return {
    name: 'neuroglancer-worker-urls',
    enforce: 'pre',
    transform(source, id) {
      if (!id.includes('/neuroglancer/lib/') || !id.endsWith('.js')) return;
      const code = source.replace(/\/\* webpackChunkName: "neuroglancer_\w+" \*\//g, '')
        // Library mode otherwise embeds every decoder in the worker's JavaScript.
        .replace(/new URL\("(\.\/[^"]+\.wasm)", import.meta.url\)/g, 'new URL("$1?no-inline", import.meta.url)');
      if (code !== source) return code;
    }
  };
}

export const tileConfig = {
  plugins: [neuroglancerWorkers()],
  resolve: {
    conditions: [...defaultClientConditions, 'neuroglancer/layer:none_by_default',
      'neuroglancer/layer/image:enabled', 'neuroglancer/datasource:none_by_default',
      'neuroglancer/datasource/precomputed:enabled', 'neuroglancer/kvstore:none_by_default',
      'neuroglancer/kvstore/http:enabled']
  },
  worker: { format: 'es', plugins: () => [neuroglancerWorkers()] },
  optimizeDeps: {
    exclude: ['neuroglancer'],
    // Its worker entry points need Vite's URL transform, but its CommonJS dependencies need prebundling.
    include: [
      'codemirror', 'codemirror/mode/javascript/javascript.js', 'codemirror/addon/lint/lint.js',
      'codemirror/addon/fold/foldcode.js', 'codemirror/addon/fold/foldgutter.js', 'codemirror/addon/fold/brace-fold.js',
      'core-js/actual/symbol/dispose.js', 'core-js/actual/symbol/async-dispose.js', 'crc-32', 'crc-32/crc32c.js',
    ].map(dependency => 'neuroglancer > ' + dependency),
  },
} satisfies UserConfig;
