import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';

export default {
	preprocess: vitePreprocess({script: true}),
	compilerOptions: {
		compatibility: {
			componentApi: 4
		},
		experimental: {
			async: true
		}
	}
};
