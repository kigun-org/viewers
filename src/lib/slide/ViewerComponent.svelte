<script lang="ts">
    import OpenSeadragon, {type FullyLoadedChangeTiledImageEvent} from 'openseadragon';
    import addScaleBar from './openseadragon-scalebar.js';
    import {onMount, tick} from "svelte";
    import Toolbar from "../common/Toolbar.svelte";

    let {
        url,
        mpp,
        onscreenshot = undefined
    }: {
        url: string,
        mpp: number,
        onscreenshot?: ((image: Blob) => void)
    } = $props()

    let viewer: OpenSeadragon.Viewer
    let viewerElement: HTMLDivElement

    let toolbarComponent: Toolbar

    let loading = $state(true)

    function saveScreenshot() {
        if (onscreenshot) {
            // viewer.scalebarInstance.getImageWithScalebarAsCanvas().toBlob((blob: Blob) => { /* ... */ })
            viewer.drawer.canvas.toBlob((blob: Blob) => {
                onscreenshot(blob)
            })
        }
    }

    onMount(() => {
        addScaleBar(OpenSeadragon)

        viewer = OpenSeadragon({
            element: viewerElement,
            tileSources: url,
            visibilityRatio: 0.7,
            minZoomImageRatio: 1,
            maxZoomPixelRatio: 1,
            showNavigator: true,
            // navigatorPosition: "BOTTOM_RIGHT",
            navigatorBorderColor: 'transparent',
            zoomInButton: toolbarComponent.getZoomInButton(),
            zoomOutButton: toolbarComponent.getZoomOutButton(),
            homeButton: toolbarComponent.getFitToWindowButton(),
            showFullPageControl: false
        })
        viewer.scalebar({
            pixelsPerMeter: 1e6 / mpp
        })
        viewer.addHandler('open', () => {
            viewer.world.getItemAt(0).addHandler('fully-loaded-change', (ev: FullyLoadedChangeTiledImageEvent) => {
                loading = !ev.fullyLoaded;
            })
        })
    })
</script>

<div bind:this={viewerElement} style="min-height: 200px; aspect-ratio: 4 / 3; background-color: #1a1a1a"></div>
<Toolbar bind:this={toolbarComponent} {loading}
         onfittowindow={() => {}}
         onscreenshot={onscreenshot ? saveScreenshot : undefined}
         onzoomin={() => {}}
         onzoomout={() => {}}/>

<style>
    :global(.openseadragon-container .navigator) {
        margin: 2.75rem 0.35rem 0 0 !important;
    }
</style>