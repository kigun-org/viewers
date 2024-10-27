<script lang="ts">
    import 'bootstrap/dist/css/bootstrap.min.css';
    import 'bootstrap-icons/font/bootstrap-icons.min.css';
    import '@fontsource/source-sans-pro';

    import VolumeViewer from "$lib/VolumeViewer.svelte";
    import ModelViewer from "$lib/ModelViewer.svelte";
    import SlideViewer from "$lib/SlideViewer.svelte";

    enum TabState {Volume, Model, Slide}

    let status: TabState = $state(TabState.Volume)

    let volumeUrl = '/examples/sample.nrrd'

    let modelUrls = [
        // '/examples/lower.stl',
        // '/examples/upper.vtp',
        '/examples/models/upper.ply',
        '/examples/models/lower.stl'
    ]

    let dziUrl = '/examples/demo.dzi'

    let imageSources: string[] = $state([])

    function saveScreenshot(imageBlob: Blob) {
        imageSources = [...imageSources, URL.createObjectURL(imageBlob)]
    }
</script>

<svelte:head>
    <title>Viewers</title>
</svelte:head>

<section class="container">
    <h1 class="title mb-4">Viewers</h1>

    <nav class="nav nav-tabs nav-fill">
        <button aria-current="page" class="nav-link" class:active={status === TabState.Volume}
                onclick={() => status = TabState.Volume}>
            <i class="bi bi-radioactive me-2"></i>
            Volume
        </button>
        <button class="nav-link" class:active={status === TabState.Model}
                onclick={() => status = TabState.Model}>
            <i class="bi bi-box me-2"></i>
            Model
        </button>
        <button class="nav-link" class:active={status === TabState.Slide}
                onclick={() => status = TabState.Slide}>
            <i class="bi bi-search me-2"></i>
            Slide
        </button>
    </nav>

    <div class="root">
        <div class="m-4">
            {#if status === TabState.Volume}
                <VolumeViewer url={volumeUrl}/>
            {:else if status === TabState.Model}
                <ModelViewer urls={modelUrls} clickToLoad={false} onscreenshot={saveScreenshot}/>
            {:else if status === TabState.Slide}
                <SlideViewer url={dziUrl}/>
            {/if}
        </div>
    </div>
</section>

{#if imageSources.length > 0}
<section class="container images">
    {#each imageSources as imageSource}
        <img src={imageSource} alt="Saved screenshot"/>
    {/each}
</section>
{/if}

<style>
    :root {
        --bs-body-font-family: "Source Sans Pro", sans-serif;
    }

    .root {
        display: flex;
        justify-content: center;
    }

    .root > div {
        flex-grow: 1;
        max-width: 90%;
    }

    .images {
        display: flex;
        flex-wrap: wrap;
        gap: 1rem;
    }

    .images img {
        height: 150px;
    }
</style>