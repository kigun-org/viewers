<script lang="ts">
    let {transparent = false, loading = false,
        onresetwl,
        onzoomin,
        onzoomout,
        onfittowindow,
        ontogglemenu, onscreenshot
    }:
    {
        transparent?: boolean,
        loading?: boolean,
        onresetwl?: () => void,
        onzoomin?: () => void,
        onzoomout?: () => void,
        onfittowindow?: () => void,
        ontogglemenu?: () => void,
        onscreenshot?: () => void
    } = $props()

    let zoomInButton: HTMLButtonElement | undefined = $state()
    let zoomOutButton: HTMLButtonElement | undefined = $state()
    let fitToWindowButton: HTMLButtonElement | undefined = $state()

    export function getZoomInButton() { return zoomInButton }

    export function getZoomOutButton() { return zoomOutButton }

    export function getFitToWindowButton() { return fitToWindowButton }
</script>

<div class="viewer_toolbar" class:is-transparent={transparent}>
    <div class="k-flex k-px-2 k-py-1 k-gap-2">
        <span class="k-loading k-loading-spinner k-loading-sm k-me-6" class:invisible={!loading} role="status"></span>

        {#if onresetwl}
            <button class="k-btn k-btn-square k-btn-sm"
                    title="Reset window/level" aria-label="Reset window/level"
                    onclick={onresetwl}>
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="#000000">
                    <path d="M17 3.34a10 10 0 1 1 -15 8.66l.005 -.324a10 10 0 0 1 14.995 -8.336m-9 1.732a8 8 0 0 0 4.001 14.928l-.001 -16a8 8 0 0 0 -4 1.072"/>
                </svg>
            </button>
        {/if}

        {#if onzoomin}
            <button class="k-btn k-btn-square k-btn-sm"
                    title="Zoom in" aria-label="Zoom in"
                    bind:this={zoomInButton} onclick={onzoomin}>
                <svg  xmlns="http://www.w3.org/2000/svg"  width="24"  height="24"  viewBox="0 0 24 24"  fill="none"  stroke="currentColor"  stroke-width="2"  stroke-linecap="round"  stroke-linejoin="round"  class="icon icon-tabler icons-tabler-outline icon-tabler-zoom-in"><path stroke="none" d="M0 0h24v24H0z" fill="none"/><path d="M10 10m-7 0a7 7 0 1 0 14 0a7 7 0 1 0 -14 0" /><path d="M7 10l6 0" /><path d="M10 7l0 6" /><path d="M21 21l-6 -6" /></svg>
            </button>
        {/if}

        {#if onzoomout}
            <button class="k-btn k-btn-square k-btn-sm"
                    title="Zoom out" aria-label="Zoom out"
                    bind:this={zoomOutButton} onclick={onzoomout}>
                <svg  xmlns="http://www.w3.org/2000/svg"  width="24"  height="24"  viewBox="0 0 24 24"  fill="none"  stroke="currentColor"  stroke-width="2"  stroke-linecap="round"  stroke-linejoin="round"  class="icon icon-tabler icons-tabler-outline icon-tabler-zoom-out"><path stroke="none" d="M0 0h24v24H0z" fill="none"/><path d="M10 10m-7 0a7 7 0 1 0 14 0a7 7 0 1 0 -14 0" /><path d="M7 10l6 0" /><path d="M21 21l-6 -6" /></svg>
            </button>
        {/if}

        {#if onfittowindow}
            <button class="k-btn k-btn-square k-btn-sm"
                    title="Fit to window" aria-label="Fit to window"
                    bind:this={fitToWindowButton} onclick={onfittowindow}>
                <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none"
                     stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M4 8v-2a2 2 0 0 1 2 -2h2"/>
                    <path d="M4 16v2a2 2 0 0 0 2 2h2"/>
                    <path d="M16 4h2a2 2 0 0 1 2 2v2"/>
                    <path d="M16 20h2a2 2 0 0 0 2 -2v-2"/>
                </svg>
            </button>
        {/if}

        {#if ontogglemenu}
            <button class="k-btn k-btn-square k-btn-sm k-ms-6"
                    title="Show/hide properties" aria-label="Show/hide properties"
                    onclick={ontogglemenu}>
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none"
                     stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M13 5h8"/>
                    <path d="M13 9h5"/>
                    <path d="M13 15h8"/>
                    <path d="M13 19h5"/>
                    <path d="M3 4m0 1a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v4a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1z"/>
                    <path d="M3 14m0 1a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v4a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1z"/>
                </svg>
            </button>
        {/if}

        {#if onscreenshot}
            <button class="k-btn k-btn-square k-btn-sm k-btn-primary k-ms-6"
                    title="Save screenshot" aria-label="Save screenshot"
                    onclick={onscreenshot}>
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none"
                     stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M5 7h1a2 2 0 0 0 2 -2a1 1 0 0 1 1 -1h6a1 1 0 0 1 1 1a2 2 0 0 0 2 2h1a2 2 0 0 1 2 2v9a2 2 0 0 1 -2 2h-14a2 2 0 0 1 -2 -2v-9a2 2 0 0 1 2 -2"/>
                    <path d="M9 13a3 3 0 1 0 6 0a3 3 0 0 0 -6 0"/>
                </svg>
            </button>
        {/if}
    </div>
</div>

<style>
    .viewer_toolbar {
        position: absolute;
        top: 0;
        left: 0;
        right: 0;
        display: flex;
        justify-content: end;
        align-items: center;
        background-color: oklch(var(--b1) / 0.8);
    }

    .viewer_toolbar.is-transparent {
        background-color: transparent;
    }

    .viewer_toolbar button {
        display: inline-flex !important;
    }
</style>