<script lang="ts">
  import OpenSeadragon from 'openseadragon';
  import addScaleBar from './openseadragon-scalebar';
  import {onMount} from "svelte";

  export let resources: Resource[] = []

  /** A base URL to prepend to all resource URLs */
  export let mediaURL = ''

  let resourceURL: string
  let mpp: number

  export let saveCallback: (blob: Blob) => void

  let viewer: OpenSeadragon
  let viewerElement: HTMLDivElement

  let zoomInButton: HTMLButtonElement
  let zoomOutButton: HTMLButtonElement
  let homeButton: HTMLButtonElement

  let loading = true

  function saveScreenshot() {
      // viewer.scalebarInstance.getImageWithScalebarAsCanvas().toBlob((blob: Blob) => {
      viewer.drawer.canvas.toBlob((blob: Blob) => {
          saveCallback(blob)
      })
  }

  onMount(() => {
      for (const resource of resources) {
          if (resource.type === "WHOLE_SLIDE") {
              resourceURL = mediaURL + resource.url
              mpp = resource.mpp
              break
          }
      }

      addScaleBar(OpenSeadragon)

      viewer = OpenSeadragon({
          element: viewerElement,
          tileSources: resourceURL,
          visibilityRatio: 0.7,
          minZoomImageRatio: 1,
          maxZoomPixelRatio: 1,
          showNavigator: true,
          // navigatorPosition: "BOTTOM_RIGHT",
          navigatorBorderColor: 'transparent',
          zoomInButton,
          zoomOutButton,
          homeButton,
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

<div class="slide_container">
    <div bind:this={viewerElement} class="slide_viewer"></div>
    <div class="slide_toolbar d-flex align-items-center justify-content-end gap-4 px-2 py-1">
        <div class="spinner-border spinner-border-sm text-secondary" class:invisible={!loading} role="status">
            <span class="visually-hidden">Loading...</span>
        </div>
        <div class="d-flex gap-1">
            <button class="btn btn-sm" bind:this={zoomInButton}>
                <i class="bi bi-zoom-in"></i>
            </button>
            <button class="btn btn-sm" bind:this={zoomOutButton}>
                <i class="bi bi-zoom-out"></i>
            </button>
            <button class="btn btn-sm" bind:this={homeButton}>
                <i class="bi bi-fullscreen"></i>
            </button>
        </div>
        {#if saveCallback !== undefined}
            <button class="btn btn-sm" on:click={saveScreenshot} title="Save screenshot">
                <i class="bi bi-camera"></i>
            </button>
        {/if}
    </div>
</div>


<style>
    .slide_container {
        position: relative;
        width: 100%;
        height: 100%;
    }

    .slide_viewer {
        aspect-ratio: 4 / 3;
        min-height: 400px;
        background-color: #1a1a1a;
    }

    .slide_toolbar {
        position: absolute;
        top: 0;
        left: 0;
        right: 0;
        background-color: rgba(var(--bs-light-rgb), 0.9);
    }

    :global(.openseadragon-container .navigator) {
        margin: 2.75rem 0.35rem 0 0 !important;
    }
</style>