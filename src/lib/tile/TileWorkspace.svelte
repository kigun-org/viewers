<script lang="ts">
    import ViewerShell from '../ui/ViewerShell.svelte';
    import type { ViewerStatus } from '../ui/ViewerFrame.svelte';
    import TilePanes from './TilePanes.svelte';
    import TileToolbar from './TileToolbar.svelte';
    import { isDataset, type Dataset } from './dataset';
    import type { openVolume } from './renderer';
    import type { ScreenshotHandler } from '../types';

    let { url, autoload, onscreenshot }: { url: string; autoload: boolean; onscreenshot?: ScreenshotHandler } = $props();
    let requested = $state(false);
    let source = $state.raw<{ dataset: Dataset; volumeUrl: URL; open: typeof openVolume }>();
    let ready = $state(false);
    let error = $state('');

    let status: ViewerStatus = $derived(error ? 'failed' : ready ? 'ready' : requested ? 'loading' : 'waiting');

    $effect(() => {
        if (autoload) requested = true;
    });

    $effect(() => {
        if (!requested) return;
        const controller = new AbortController();
        async function load() {
            try {
                const response = await fetch(url, { signal: controller.signal });
                if (!response.ok) throw new Error(`Could not read the tile manifest (HTTP ${response.status}).`);
                const dataset: unknown = await response.json().catch(() => null);
                if (!isDataset(dataset)) throw new Error('Invalid tile manifest. Provide the dataset.json from a tile export.');
                const { openVolume } = await import('./renderer');
                if (!controller.signal.aborted) source = { dataset, volumeUrl: new URL('volume/', response.url), open: openVolume };
            } catch (cause) {
                if (!controller.signal.aborted) error = cause instanceof Error ? cause.message : String(cause);
            }
        }
        void load();
        return () => controller.abort();
    });
</script>

<ViewerShell label={source?.dataset.name ?? 'Tile viewer'} {status} {error}
             mountWhileLoading={!!source} onload={() => requested = true}>
    {#snippet loadingToolbar()}<TileToolbar loading {onscreenshot}/>{/snippet}
    {#if source}
        <TilePanes {...source} {onscreenshot} onready={() => ready = true} onerror={message => error = message} />
    {/if}
</ViewerShell>
