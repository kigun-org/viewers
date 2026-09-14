import { mount } from 'svelte';
import App from './demo/App.svelte';

mount(App, {
	target: document.getElementById('app')!,
});
