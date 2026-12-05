import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';

export default {
	preprocess: vitePreprocess({script: true}),
	compilerOptions: {
		customElement: ({ filename }) => filename.endsWith('.ce.svelte'),
		compatibility: {
			componentApi: 4
		},
		experimental: {
			async: true
		}
	}
};
