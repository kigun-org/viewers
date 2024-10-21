<script lang="ts">
    import Toolbar from "./common/Toolbar.svelte";
    import VolumeLoader from "./volume/VolumeLoader.svelte";

    let { url, clickToLoad = true } : { url: string, clickToLoad?: boolean } = $props()

    enum ViewerState {
        Initialized,
        Loading,
        Ready,
        Error
    }

    let status = $state(ViewerState.Initialized)

    let volume: Object|undefined = $state(undefined)

    function loadVolume() {
        status = ViewerState.Loading
    }

    function volumeLoaded(loadedVolume) {
        volume = loadedVolume
        status = ViewerState.Ready
        $inspect(volume)
    }

    if (!clickToLoad) {
        loadVolume()
    }
</script>

<div class="viewer-container">
    {#if status === ViewerState.Initialized}
        <div class="click-container">
            <button class="btn" onclick={loadVolume}>
                <i class="bi bi-download fs-1"></i>
                <h1>Click to load data</h1>
            </button>
        </div>
    {:else if status === ViewerState.Loading}
        <div class="click-container">
            <VolumeLoader {url} onready={volumeLoaded} />
        </div>
    {:else if status === ViewerState.Ready}
        <Toolbar/>
        <h1>Volume viewer</h1>

        {#if volume}
        <pre>
Image type: {volume.imageType.componentType}
Size: {volume.size}
Spacing: {volume.spacing}
        </pre>
        {/if}
    {:else if status === ViewerState.Error}
        <h1>Error</h1>
    {/if}
</div>

<style>
    .viewer-container {
        position: relative;
        aspect-ratio: 4 / 3;
        background-color: darkseagreen;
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