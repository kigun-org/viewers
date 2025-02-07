<script lang="ts">
  import OpenSeadragon from 'openseadragon';
  import addScaleBar from './openseadragon-scalebar';
  import {onMount} from "svelte";
  import Toolbar from "../common/Toolbar.svelte";

  export let url: string
  export let mpp: number

  export let onscreenshot: ((image: Blob) => void) | undefined

  let saveScreenshot = undefined
  if (onscreenshot !== undefined) {
      saveScreenshot = () => {
          // viewer.scalebarInstance.getImageWithScalebarAsCanvas().toBlob((blob: Blob) => { /* ... */ })
          viewer.drawer.canvas.toBlob((blob: Blob) => {
              onscreenshot(blob)
          })
      }
  }

  let toolbar: Toolbar

  let viewer: OpenSeadragon
  let viewerElement: HTMLDivElement

  let loading = true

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
          zoomInButton: toolbar.getZoomInButton(),
          zoomOutButton: toolbar.getZoomOutButton(),
          homeButton: toolbar.getFitToWindowButton(),
          showFullPageControl: false
      })
      viewer.scalebar({
          pixelsPerMeter: 1e6 / mpp
      })
      viewer.addHandler('open', () => {
          viewer.world.getItemAt(0).addHandler('fully-loaded-change', (ev: Object) => {
              loading = !ev.fullyLoaded;
          })
      })
  })
</script>

<div bind:this={viewerElement} class="slide_viewer"></div>
<Toolbar bind:this={toolbar} {loading}
         onzoomin={() => {}} onzoomout={() => {}} onfittowindow={() => {}}
         onscreenshot={saveScreenshot}/>

<style>
    .slide_viewer {
        aspect-ratio: 4 / 3;
        min-height: 400px;
        background-color: #1a1a1a;
    }

    :global(.openseadragon-container .navigator) {
        margin: 2.75rem 0.35rem 0 0 !important;
    }
</style>