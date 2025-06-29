<script lang="ts">
    import 'bootstrap/dist/css/bootstrap.min.css';
    import '@fontsource/source-sans-pro';

    import SlideViewer from "$lib/SlideViewer.svelte";
    import DICOMLoader from "$lib/loaders/dicom/DICOMLoader.svelte";
    import PDFLoader from "$lib/loaders/pdf/PDFLoader.svelte";
    import VolumeViewer from "$lib/VolumeViewer.svelte";

    enum TabState {Volume, Model, Slide, DICOM, PDF}

    let status: TabState = $state(TabState.Volume)

    let modelResources = [
        {
            type: "MODEL",
            url: '/examples/models/upper.ply'
        },
        {
            type: "MODEL",
            url: '/examples/models/lower.stl'
        }
    ]

    let volumeResource = {
        type: "VOLUME",
        url: '/examples/sample.nrrd'
    }

    let slideResource = {
        type: "WHOLE_SLIDE" as "WHOLE_SLIDE",
        url: '/examples/demo.dzi',
        params: {
            mpp: 0.22044397416396622
        }
    }

    let resources = [
,       volumeResource,
        // {
        //     type: "VOLUME",
        //     url: '/examples/20240413.nrrd'
        // },
        ...modelResources
    ]

    let histologyResources = [
        {
            type: "VOLUME",
            url: '/examples/histology/ileum stack no glitch transferred colour complete-1.nrrd',
            params: {
                "rgb": true,
                "color_transfer": [],
                "piecewise": [
                    [350.0, 0.1],
                    [353.0, 0.1],
                    [355.0, 0.0]
                ],
                "shading": false,
                "level": 127.5,
                "window": 255
            }
        },
        {
            type: "MODEL",
            url: '/examples/histology/ileum stack no glitch transferred colour complete-1 Segment.stl',
            params: {
                color: [1.0, 0.0, 1.0]
            }
        }
    ]

    let dicomFiles: File[] = $state([])

    let pdfFile: File|undefined = $state(undefined)

    let imageSources: string[] = $state([])

    function saveScreenshot(imageBlob: Blob) {
        imageSources = [...imageSources, URL.createObjectURL(imageBlob)]
    }

    function onLoadComplete(image) {
        console.log(image)
    }

    function onUploadPDF(files: File[], progressCallback) {
        console.log(files)
    }
</script>

<svelte:head>
    <title>Viewers</title>
</svelte:head>

<!--<Slice {resources} />-->

<section class="container">
    <h1 class="title mb-4">Viewers</h1>

    <nav class="nav nav-tabs nav-fill">
        <button aria-current="page" class="nav-link" class:active={status === TabState.Volume}
                onclick={() => status = TabState.Volume}>
            Volume
        </button>
        <button class="nav-link" class:active={status === TabState.Model}
                onclick={() => status = TabState.Model}>
            Model
        </button>
        <button class="nav-link" class:active={status === TabState.Slide}
                onclick={() => status = TabState.Slide}>
            Slide
        </button>
        <button class="nav-link" class:active={status === TabState.DICOM}
                onclick={() => status = TabState.DICOM}>
            DICOM
        </button>
        <button class="nav-link" class:active={status === TabState.PDF}
                onclick={() => status = TabState.PDF}>
            PDF
        </button>
    </nav>

    <div class="root">
        <div class="m-4">
            {#if status === TabState.Volume}
                <VolumeViewer resources={[volumeResource]} clickToLoad={true} screenshotCallback={saveScreenshot}/>
            {:else if status === TabState.Model}
                <VolumeViewer resources={modelResources} clickToLoad={true} screenshotCallback={saveScreenshot}/>
            {:else if status === TabState.Slide}
                <SlideViewer resource={slideResource} onscreenshot={saveScreenshot} />
            {:else if status === TabState.DICOM}
                {#if dicomFiles.length === 0}
                    <input type="file" onchange={e => dicomFiles = e.target.files} multiple webkitdirectory>
                {:else}
                    <DICOMLoader fileList={dicomFiles} loadcomplete={onLoadComplete} />
                {/if}
            {:else if status === TabState.PDF}
                {#if !pdfFile}
                    <input type="file" onchange={e => pdfFile = e.target.files[0]}>
                {:else}
                    <PDFLoader file={pdfFile} upload={onUploadPDF} />
                {/if}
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