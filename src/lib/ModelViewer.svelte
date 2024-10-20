<script lang="ts">
    import Toolbar from "$lib/common/Toolbar.svelte";
    import URLLoader from "$lib/model/ModelLoader.svelte";

    let { urls, clickToLoad = true } : { urls: string[], clickToLoad: boolean } = $props()

    enum ViewerState {
        Initialized,
        Loading,
        Ready,
        Error
    }

    let status = $state(ViewerState.Initialized)

    let models: [] = $state([])

    function loadModel() {
        status = ViewerState.Loading
    }

    function modelsLoaded(loadedModels) {
        models = loadedModels
        status = ViewerState.Ready
        $inspect(models)
    }

    if (!clickToLoad) {
        loadModel()
    }
</script>

<div class="viewer-container">
    {#if status === ViewerState.Initialized}
        <div class="click-container">
            <button class="btn" onclick={loadModel}>
                <i class="bi bi-download fs-1"></i>
                <h1>Click to load data</h1>
            </button>
        </div>
    {:else if status === ViewerState.Loading}
        <div class="click-container">
            <URLLoader {urls} onready={modelsLoaded} />
        </div>
    {:else if status === ViewerState.Ready}
        <Toolbar/>
        <h1>Model viewer</h1>

        <pre>
        {#each models as model}
            Points: {model.getOutputData().getNumberOfPoints()}
            Polys: {model.getOutputData().getNumberOfPolys()}
        {/each}
        </pre>
    {:else if status === ViewerState.Error}
        <h1>Error</h1>
    {/if}
</div>

<style>
    .viewer-container {
        position: relative;
        aspect-ratio: 4 / 3;
        background-color: beige;
    }

    .click-container {
        display: flex;
        justify-content: center;
        align-items: center;
        height: 100%;
    }

    .click-container > button {
        display: flex;
        flex-direction: column;
        gap: 1rem;
        align-items: center;
        padding: 3rem 2rem;
        cursor: pointer;
    }
</style>