<script module lang="ts">
    export const baseExamples = {
        fourPane: 'Four-pane',
        zoomable: 'Image (tiled)',
        manual: 'Volume with loading',
        loader: 'Loader',
        error: 'Error',
    } as const;
</script>

<script lang="ts">
    import '../lib/FourPaneViewer.ce.svelte';
    import LoaderDemo from './LoaderDemo.svelte';
    import type { PreviewResource } from '../lib/four-pane/previewResource';
    import volume from './previews/volume.png?url&no-inline';
    import image from './previews/resolution-target.png?url&no-inline';
    import { saveScreenshot } from './saveScreenshot.js';

    let { selected }: { selected: string } = $props();

    const volumeResources: PreviewResource[] = [{type: 'VOLUME', name: 'Volume phantom', url: volume}];
    const imageResources: PreviewResource[] = [
        {type: 'IMAGE_TILED', name: 'Resolution target', url: image, annotation: 'Center'},
    ];

    function enableScreenshot(viewer: HTMLElement) {
        Object.assign(viewer, {capture: () => saveScreenshot(viewer)});
    }
</script>

{#if selected === baseExamples.fourPane}
    <four-pane-viewer id="volume" autoload resources={volumeResources} {@attach enableScreenshot}></four-pane-viewer>
{:else if selected === baseExamples.zoomable}
    <four-pane-viewer id="image" label="Zoomable viewer" layout="single" autoload
        resources={imageResources} {@attach enableScreenshot}></four-pane-viewer>
{:else if selected === baseExamples.manual}
    <four-pane-viewer id="volume-manual" label="Volume viewer with manual loading"
        resources={volumeResources} {@attach enableScreenshot}></four-pane-viewer>
{:else if selected === baseExamples.loader}
    <LoaderDemo resource={volumeResources[0]}/>
{:else if selected === baseExamples.error}
    <four-pane-viewer label="Viewer error" autoload></four-pane-viewer>
{/if}
