<script lang="ts">
    import Contrast from '@lucide/svelte/icons/contrast';
    import type { Snippet } from 'svelte';
    import ViewerPanel from '../four-pane/ViewerPanel.svelte';
    import ViewerControls from '../ui/ViewerControls.svelte';
    import type { openVolume } from './renderer';
    import type { ScreenshotHandler } from '../types';

    let { viewer, loading = false, streaming = false, contrast, onscreenshot }: {
        viewer?: ReturnType<typeof openVolume>;
        loading?: boolean;
        streaming?: boolean;
        contrast?: Snippet;
        onscreenshot?: ScreenshotHandler;
    } = $props();

    async function capture() {
        const current = viewer;
        const handler = onscreenshot;
        if (!current || !handler) return;
        const image = await current.screenshot();
        if (viewer === current && onscreenshot === handler) await handler(image);
    }
</script>

<ViewerControls {loading} {streaming} resetCamera={() => viewer?.resetView()}
                capture={onscreenshot ? capture : undefined}>
    {#snippet additional()}
        <ViewerPanel label="Contrast" icon={Contrast} panelLabel="Shared contrast" disabled={loading} children={contrast}/>
    {/snippet}
</ViewerControls>
