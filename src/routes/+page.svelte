<script lang="ts">
    import 'bootstrap/dist/css/bootstrap.min.css';
    import 'bootstrap-icons/font/bootstrap-icons.min.css';
    import '@fontsource/source-sans-pro';

    import VolumeViewer from "$lib/VolumeViewer.svelte";
    import ModelViewer from "$lib/ModelViewer.svelte";
    import SlideViewer from "$lib/SlideViewer.svelte";

    enum TabState {
        Volume,
        Model,
        Slide
    }

    let status: TabState = TabState.Model


    let modelUrls = [
        // '/examples/lower.stl',
        // '/examples/upper.vtp',
        '/examples/models/upper.ply',
        '/examples/models/lower.stl'
    ]

    let volumeUrl = '/examples/sample.nrrd'

    let dziUrl = '/examples/demo.dzi'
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
                <ModelViewer urls={modelUrls} clickToLoad={false}/>
            {:else if status === TabState.Slide}
                <SlideViewer url={dziUrl}/>
            {/if}
        </div>
    </div>
</section>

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
</style>