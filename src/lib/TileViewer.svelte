<script lang="ts">
    import type { ScreenshotHandler, TileResource } from './types';
    import {getSingleResource} from './ui/resourceInput';
    import ViewerShell from './ui/ViewerShell.svelte';
    import TileWorkspace from './tile/TileWorkspace.svelte';

    let { resources, autoload = false, onscreenshot }: {
        resources: readonly TileResource[];
        autoload?: boolean;
        onscreenshot?: ScreenshotHandler;
    } = $props();

    let input = $derived(getSingleResource(resources, 'VOLUME_TILED'));
    let url = $derived.by(() => {
        if (!input.resource) return;
        try {
            const manifest = new URL(input.resource.url, document.baseURI);
            if (manifest.protocol === 'http:' || manifest.protocol === 'https:') return manifest.href;
        } catch {
            return;
        }
    });
</script>

{#key resources}
    {#key url}
        {#if url}
            <TileWorkspace {url} {autoload} {onscreenshot} />
        {:else}
            <ViewerShell label="Tile viewer" status="failed"
                         error={input.error ?? 'Provide an HTTP or HTTPS tile manifest URL.'} />
        {/if}
    {/key}
{/key}
