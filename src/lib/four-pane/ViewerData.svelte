<script lang="ts">
    import { emptyInputMessage } from '../ui/resourceInput';
    import ViewerFrame from '../ui/ViewerFrame.svelte';
    import { onDestroy, untrack, type Snippet } from 'svelte';
    import { loadPreview, type PreviewResource, type LoadedPreview } from './previewResource';
    import type { DownloadProgress } from '../download';

    let {resources, autoload, error, label, children: content}: {
        resources: PreviewResource[];
        autoload: boolean;
        error: string;
        label: string;
        children: Snippet<[LoadedPreview[]]>;
    } = $props();
    let status = $state<'waiting' | 'loading' | 'ready' | 'failed'>('waiting');
    let loaded = $state.raw<LoadedPreview[]>([]);
    let progress = $state<DownloadProgress[]>([]);
    let downloads = $derived(resources.map(({name, url}, i) => ({name, url, progress: progress[i]})));
    let failure = $state('');
    const controller = new AbortController();

    async function load() {
        if (status !== 'waiting' || error || !resources.length) return;
        status = 'loading';
        try {
            const result = await Promise.all(resources.map((resource, index) =>
                loadPreview(resource, controller.signal, update => progress[index] = update)
            ));
            if (controller.signal.aborted) return;
            loaded = result;
            status = 'ready';
        } catch (cause) {
            if (controller.signal.aborted) return;
            controller.abort();
            failure = cause instanceof Error ? cause.message : 'The data could not be loaded.';
            status = 'failed';
        }
    }

    $effect(() => {
        if (autoload && !error) untrack(load);
    });
    onDestroy(() => controller.abort());
</script>

<ViewerFrame {label} {downloads} status={!resources.length || error ? 'failed' : status}
    error={!resources.length ? emptyInputMessage : error || failure} onload={load}>
    {#snippet children()}{@render content(loaded)}{/snippet}
</ViewerFrame>
