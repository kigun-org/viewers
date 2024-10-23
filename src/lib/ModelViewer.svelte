<script lang="ts">
    import ModelLoader from "./model/ModelLoader.svelte";
    import ViewerComponent from "./model/ViewerComponent.svelte";
    import Toolbar from "./common/Toolbar.svelte";
    import PropertiesList from "$lib/common/PropertiesList.svelte";

    let {urls, clickToLoad = true}: { urls: string[], clickToLoad: boolean } = $props()

    let models: Object[] = $state([])

    function modelsLoaded(loadedModels) {
        models = loadedModels.map(data => { return {
            id: 42,
            caption: "Upper arch",
            type: "MODEL",
            source: data,
            params: {
                visible: true,
                opacity: 1.0,
                color: [0.8, 0.8, 1.0],
                showTexture: true
            }
        } })
    }

    let viewer: ViewerComponent
    let menuVisible = $state(true)

    function fitToWindow() {
        console.log("fit to view")
    }

    function toggleMenu() {
        menuVisible = !menuVisible
    }

    function screenshot() {
        console.log("screenshot")
    }
</script>

<div class="viewer-container">
    {#if models.length === 0}
        <ModelLoader {urls} {clickToLoad}
                     onready={modelsLoaded}/>
    {:else}
        <ViewerComponent bind:this={viewer} bind:models={models}/>
        <Toolbar onfittowindow={fitToWindow} ontogglemenu={toggleMenu} onscreenshot={screenshot}/>
        {#if menuVisible}
            <PropertiesList bind:models={models}/>
        {/if}
    {/if}
</div>

<style>
    .viewer-container {
        position: relative;
        aspect-ratio: 4 / 3;
        background-color: var(--bs-primary-bg-subtle);
    }
</style>