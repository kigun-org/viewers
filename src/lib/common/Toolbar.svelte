<script lang="ts">
    let {transparent = false, onresetwl, onfittowindow, ontogglemenu, onscreenshot}: {
        transparent?: boolean,
        onresetwl?: () => void,
        onfittowindow?: () => void,
        ontogglemenu?: () => void,
        onscreenshot?: () => void
    } = $props()
</script>

<div class="toolbar px-2 py-1" class:is-transparent={transparent}>
    <div class="d-flex">
        {#if onresetwl}
            <button class="btn btn-sm btn-light" title="Reset window/level" aria-label="Reset window/level"
                    onclick={onresetwl}>
                <i class="bi bi-circle-half"></i>
            </button>
        {/if}

        {#if onfittowindow}
            <button class="btn btn-sm btn-light" title="Fit to window" aria-label="Fit to window"
                    onclick={onfittowindow}>
                <i class="bi bi-fullscreen"></i>
            </button>
        {/if}

        <div class="ms-4">
            {#if ontogglemenu}
                <button class="btn btn-sm btn-light" title="Show/hide properties" aria-label="Show/hide properties"
                        onclick={ontogglemenu}>
                    <i class="bi bi-list-check"></i>
                </button>
            {/if}

            {#if onscreenshot}
                <button class="btn btn-sm btn-primary" title="Save screenshot" aria-label="Save screenshot"
                        onclick={onscreenshot}>
                    <i class="bi bi-camera"></i>
                </button>
            {/if}
        </div>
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
        background-color: rgba(255, 255, 255, 0.8);
    }

    .toolbar.is-transparent {
        background-color: transparent;
    }
</style>