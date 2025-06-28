<script lang="ts">
    import "./tailwind.css";

    import Toolbar from "./common/Toolbar.svelte";
    import VolumeLoader from "./volume/VolumeLoader.svelte";
    import LoadVolume from "./volume/LoadVolume.svelte";

    let { url, clickToLoad = true } : { url: string, clickToLoad?: boolean } = $props()

    enum ViewerState {
        Initialized,
        Loading,
        Ready,
        Error
    }

    let status = $state(ViewerState.Initialized)

    let volume: Object|undefined = $state(undefined)

    let viewerComponent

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

<div class="viewers" style="aspect-ratio: 4 / 3">
    <div class="k-relative k-h-full k-bg-base-200">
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
            <LoadVolume bind:this={viewerComponent} />
    <!--        <Toolbar/>-->

            <div class="toolbar px-2 py-1">
                <button onclick={viewerComponent.prevSlice}>Previous</button>
                <button onclick={viewerComponent.nextSlice}>Next</button>
            </div>
    <!--        <pre>-->
    <!--Image type: {volume.imageType.componentType}-->
    <!--Size: {volume.size}-->
    <!--Spacing: {volume.spacing}-->
    <!--        </pre>-->
        {:else if status === ViewerState.Error}
            <h1>Error</h1>
        {/if}
    </div>
</div>

<style>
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

    .toolbar {
        position: absolute;
        top: 0;
        left: 0;
        right: 0;
        display: flex;
        align-items: center;
        background-color: rgba(255, 255, 255, 0.8);
    }
</style>