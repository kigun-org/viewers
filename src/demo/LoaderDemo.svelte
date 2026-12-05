<script lang="ts">
    import {onMount} from 'svelte';
    import ViewerShell from '../lib/ui/ViewerShell.svelte';
    import ReadyViewer from '../lib/four-pane/ReadyViewer.svelte';
    import {loadPreview, type LoadedPreview, type PreviewResource} from '../lib/four-pane/previewResource';

    let {resource}: {resource: PreviewResource} = $props();
    const files = [
        {url: '/examples/histology/ileum%20stack%20no%20glitch%20transferred%20colour%20complete-1%20Segment.stl', total: 20_000_000, duration: 6000},
        {url: '/examples/models/upper.ply', total: 8_000_000, duration: 3000},
    ];
    const downloadTime = Math.max(...files.map(file => file.duration));
    const initializationTime = 2500;
    let elapsed = $state(0);
    let preview = $state.raw<LoadedPreview>();
    let error = $state('');
    let downloads = $derived(files.map(({url, duration, total}) => ({
        url,
        progress: {loaded: Math.min(total, Math.floor(total * elapsed / duration)), total, complete: elapsed >= duration},
    })));
    let initializing = $derived(elapsed >= downloadTime);
    let ready = $derived(!!preview && elapsed >= downloadTime + initializationTime);

    onMount(() => {
        const controller = new AbortController();
        const start = performance.now();
        const timer = window.setInterval(() => {
            elapsed = performance.now() - start;
            if (elapsed >= downloadTime + initializationTime) window.clearInterval(timer);
        }, 100);

        // The sample is local. Simulate transfer speeds so the phases are visible even with a warm cache.
        loadPreview(resource, controller.signal, () => {}).then(result => {
            preview = result;
        }).catch(cause => {
            if (controller.signal.aborted) return;
            window.clearInterval(timer);
            error = cause instanceof Error ? cause.message : 'The data could not be loaded.';
        });
        return () => {
            window.clearInterval(timer);
            controller.abort();
        };
    });
</script>

<ViewerShell label="Loader demo" status={error ? 'failed' : ready ? 'ready' : 'loading'} {error}
             {downloads} mountWhileLoading={initializing}>
    {#if preview}
        <div style:display={ready ? 'contents' : 'none'}>
            <ReadyViewer resources={[preview]} layout="four"/>
        </div>
    {/if}
</ViewerShell>
