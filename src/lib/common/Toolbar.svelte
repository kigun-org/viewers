<script lang="ts">
    let {transparent = false, onresetwl, onfittowindow, ontogglemenu, onscreenshot}: {
        transparent?: boolean,
        onresetwl?: () => void,
        onfittowindow?: () => void,
        ontogglemenu?: () => void,
        onscreenshot?: () => void
    } = $props()
</script>

<div class="toolbar k-px-3 k-py-1" class:is-transparent={transparent}>
    <div class="k-flex">
        {#if onresetwl}
            <button class="k-btn k-btn-square k-btn-sm" title="Reset window/level" aria-label="Reset window/level"
                    onclick={onresetwl}>
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="#000000">
                    <path d="M17 3.34a10 10 0 1 1 -15 8.66l.005 -.324a10 10 0 0 1 14.995 -8.336m-9 1.732a8 8 0 0 0 4.001 14.928l-.001 -16a8 8 0 0 0 -4 1.072"/>
                </svg>
            </button>
        {/if}

        {#if onfittowindow}
            <button class="k-btn k-btn-square k-btn-sm k-ms-4" title="Fit to window" aria-label="Fit to window"
                    onclick={onfittowindow}>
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
            <button class="k-btn k-btn-square k-btn-sm k-ms-12" title="Show/hide properties"
                    aria-label="Show/hide properties"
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
            <button class="k-btn k-btn-square k-btn-sm k-btn-primary k-ms-4" title="Save screenshot"
                    aria-label="Save screenshot"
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
    .toolbar {
        position: absolute;
        top: 0;
        left: 0;
        right: 0;
        display: flex;
        justify-content: end;
        align-items: center;
        background-color: oklch(var(--b1) / 0.8);
    }

    .toolbar.is-transparent {
        background-color: transparent;
    }
</style>