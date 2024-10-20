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

    let status: TabState = TabState.Volume
</script>

<svelte:head>
    <title>Viewers</title>
</svelte:head>

<section class="container">
    <h1 class="title mb-4">Viewers</h1>

    <nav class="nav nav-tabs nav-fill">
        <button aria-current="page" class="nav-link" class:active={status === TabState.Volume}
                onclick={() => status = TabState.Volume}>Volume
        </button>
        <button class="nav-link" class:active={status === TabState.Model}
                onclick={() => status = TabState.Model}>Model
        </button>
        <button class="nav-link" class:active={status === TabState.Slide}
                onclick={() => status = TabState.Slide}>Slide
        </button>
    </nav>

    <div class="root">
        <div class="m-4">
            {#if status === TabState.Volume}
                <VolumeViewer/>
            {:else if status === TabState.Model}
                <ModelViewer/>
            {:else if status === TabState.Slide}
                <SlideViewer/>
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