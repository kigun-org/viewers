<script lang="ts">
    import type vtkImageData from '@kitware/vtk.js/Common/DataModel/ImageData';
    import DICOMLoader from "$lib/loaders/dicom/DICOMLoader.svelte";
    import PDFLoader from "$lib/loaders/pdf/PDFLoader.svelte";
    import type {SceneResource, ModelResource, VolumeResource} from "$lib/volume/types";
    import {boneProfile} from "$lib/volume/renderProfile";
    import VolumeViewer from "$lib/VolumeViewer.svelte";
    import TileViewer from "$lib/TileViewer.svelte";
    import MapViewer from "$lib/MapViewer.svelte";
    import {type ZoomableResource, type GLTFModelResource, ResourceType} from "$lib/types";
    import Model from "$lib/Model.svelte";
    import Zoomable from "$lib/Zoomable.svelte";
    import ViewerShell from '$lib/ui/ViewerShell.svelte';
    import BaseViewers, { baseExamples } from './BaseViewers.svelte';

    const TabState = {
        Base: 'Base',
        Volume: 'Volume',
        Model: 'Model',
        Tile: 'Volume (tiled)',
        Zoomable: 'Image (tiled)',
        Map: 'Map',
        DICOM: 'DICOM',
        PDF: 'PDF',
    } as const

    type TabState = (typeof TabState)[keyof typeof TabState]

    const categories = [
        {name: 'Viewers', tabs: [TabState.Base, TabState.Volume, TabState.Model, TabState.Tile, TabState.Zoomable, TabState.Map]},
        {name: 'Loaders', tabs: [TabState.DICOM, TabState.PDF]},
    ]

    let status: TabState = $state(TabState.Base)

    let model1: ModelResource = {
        type: ResourceType.MODEL,
        url: '/examples/models/lower.stl'
    }

    let model2: ModelResource = {
        type: ResourceType.MODEL,
        url: '/examples/models/upper.ply'
    }

    let volume_fovL_resS: VolumeResource = {
        type: ResourceType.VOLUME,
        url: '/examples/20231125.nrrd',
        params: boneProfile
    }

    let volume_fovS_resS: VolumeResource = {
        type: ResourceType.VOLUME,
        url: '/examples/sample.nrrd',
        params: boneProfile
    }

    let volume_fosS_resL: VolumeResource = {
        type: ResourceType.VOLUME,
        // url: '/examples/20240413.nrrd'
        url: '/examples/20250704.nrrd',
        params: boneProfile
    }

    let twoVolumes: SceneResource[] = [
        volume_fovL_resS,
        {
            type: ResourceType.VOLUME,
            url: '/examples/20240413.nrrd'
        },
    ]

    let modelDoesNotExist: ModelResource = {
        type: ResourceType.MODEL,
        url: 'blabla.stl'
    }

    let volumeDoesNotExist: VolumeResource = {
        type: ResourceType.VOLUME,
        url: 'blabla.nrrd'
    }

    let histology_brain: SceneResource[] = [
        {
            type: ResourceType.VOLUME,
            url: '/examples/histology/adjC3_tau7_isovol_Ch3-1.tif',
            params: {
                window: 255, level: 127.5, shading: false,
                "color_transfer": [
                    [100.0, 0.2, 0.2, 0.2],
                    [150.0, 1.0, 0.0, 0.0]
                ],
                "piecewise": [
                    [50.0, 0.0],
                    [100.0, 0.01],
                    [300.0, 0.3]
                ],
            }
        }
    ]

    let histology_embryo: SceneResource[] = [
        {
            type: ResourceType.VOLUME,
            url: '/examples/histology/embryo_colorized-1.tif',
            params: {
                rgb: true
            }
        }
    ]

    let histology_ileum_tif_lores: SceneResource[] = [
        {
            type: ResourceType.VOLUME,
            url: '/examples/histology/ileum stack no glitch transferred colour complete-2.tif'
        }
    ]

    let histology_ileum_tif: SceneResource[] = [
        {
            type: ResourceType.VOLUME,
            url: '/examples/histology/ileum stack no glitch transferred colour complete-1.tif'
        }
    ]

    let histology_ileum_nrrd: SceneResource[] = [
        {
            type: ResourceType.VOLUME,
            url: '/examples/histology/ileum stack no glitch transferred colour complete-1.nrrd'
        }
    ]

    let histology3: SceneResource[] = [
        ...histology_ileum_tif,
        {
            type: ResourceType.MODEL,
            url: '/examples/histology/ileum stack no glitch transferred colour complete-1 Segment.stl',
            params: {
                color: [0.8, 0.5, 1.0]
            }
        }
    ]

    const resources: Record<string, SceneResource[]> = {
        model_stl: [model1],
        model_ply: [model2],
        model: [model1, model2],
        volume_fovS_resS: [volume_fovS_resS],
        volume_fovS_resL: [volume_fosS_resL],
        volume_fovL_resS: [volume_fovL_resS],
        volume_and_model: [model1, model2, volume_fovS_resS],
        hist_brain: histology_brain,
        hist_embryo: histology_embryo,
        hist_ileum_tif_lores: histology_ileum_tif_lores,
        hist_ileum_tif: histology_ileum_tif,
        hist_ileum_nrrd: histology_ileum_nrrd,
        hist_ileum_segment: histology3,
        err_no_input: [],
        err_2_volumes: twoVolumes,
        err_model_does_not_exist: [modelDoesNotExist],
        err_volume_does_not_exist: [volumeDoesNotExist],
        err_volume_and_model_does_not_exist: [modelDoesNotExist, volumeDoesNotExist]
    }


    const modelBaseURL = '/extra'

    const astronautModel: GLTFModelResource = {
        type: ResourceType.MODEL_GLTF,
        url: "/examples/ar_models/Astronaut.glb",
        poster: "/examples/ar_models/poster-astronaut.webp",
        annotations: [{
            id: '97d01785-bdc3-46ec-94d6-c03700c72d7c',
            motivation: 'identifying',
            body: {value: 'Red button (Left)'},
            selector: {
                normal: '0.3864358214576063m -0.09021018211493947m 0.9178940455941387m',
                position: '0.08937780721139463m 1.0173215524846315m 0.2914257067588304m',
            },
            creator: {id: 1, username: 'Mihai'},
            created: '2023-08-23T10:30:00Z',
        }],
    }

    const artResource: ZoomableResource = {
        type: ResourceType.IMAGE_TILED,
        url: '/examples/dzi/woman_with_a_parasol_-_madame_monet_and_her_son_1983.1.29.dzi',
        annotations: [
            {
                id: '361bc029-f309-4718-bfdb-985e688dcfb9', motivation: 'identifying', body: {value: 'Woman'},
                selector: {type: 'RECTANGLE', geometry: {
                    x: 1813.271887159533, y: 654.3771887159534, w: 256.99610894941634, h: 278.9105058365757, rot: 0,
                    bounds: {"minX": 1813.271887159533, "minY": 654.3771887159534, "maxX": 2070.2679961089493, "maxY": 933.287694552529},
                }},
            },
            {
                id: '81dcca6c-26e3-4746-ac7e-e58b919e232b', motivation: 'identifying', body: {value: 'Child'},
                selector: {type: 'RECTANGLE', geometry: {
                    x: 809.1940661478599, y: 2256.120379377432, w: 183.28404669260715, h: 151.40856031128396, rot: 0,
                    bounds: {"minX": 809.1940661478599, "minY": 2256.120379377432, "maxX": 992.478112840467, "maxY": 2407.528939688716},
                }},
            },
        ],
    }

    const zoomableSamples: Record<string, () => ZoomableResource | Promise<ZoomableResource>> = {
        'Woman with a Parasol': () => artResource,
        'M29 Lung': () => loadSlideResource('M29_Lung'),
        'M25 Palatine tonsil': () => loadSlideResource('M25_Palatine_tonsil'),
    }

    const samplesByTab: Partial<Record<TabState, string[]>> = {
        [TabState.Base]: Object.values(baseExamples),
        [TabState.Volume]: Object.keys(resources),
        [TabState.Zoomable]: Object.keys(zoomableSamples),
    }
    let samples = $derived(samplesByTab[status])
    let selectedSample = $state<string>(baseExamples.fourPane)

    function openTab(tab: TabState) {
        status = tab
        selectedSample = samplesByTab[tab]?.[0] ?? ''
    }

    async function loadSlideResource(stem: string): Promise<ZoomableResource> {
        const response = await fetch(`/examples/dzi/${stem}.json`)
        if (!response.ok) throw new Error(`Could not load ${stem}.json (HTTP ${response.status})`)
        const slide: Omit<ZoomableResource, 'type'> = await response.json()
        return {...slide, type: ResourceType.IMAGE_TILED}
    }

    let dicomFiles = $state<FileList | null>(null)

    let pdfFile: File | undefined = $state(undefined)

    let imageSources: string[] = $state([])

    function demoScreenshot(image: Blob) {
        imageSources = [...imageSources, URL.createObjectURL(image)]
    }

    function onLoadComplete(image: vtkImageData) {
        console.log(image)
    }

    async function onUploadPDF(files: File[]) {
        console.log(files)
    }
</script>

<svelte:head>
    <title>Viewers Demo</title>
</svelte:head>

<section class="container">
    <h1 class="title mb-4">Viewers Demo</h1>

    <nav class="categories" aria-label="Demo categories">
        {#each categories as category (category.name)}
            <div class="category-group" role="group" aria-label={category.name}>
                <span aria-hidden="true">{category.name}</span>
                {#each category.tabs as tab (tab)}
                    <button class:active={status === tab} aria-current={status === tab ? 'true' : undefined}
                            onclick={() => openTab(tab)}>{tab}</button>
                {/each}
            </div>
        {/each}
    </nav>

    {#if samples}
        <nav class="categories" aria-label={status + ' examples'}>
            {#each samples as sample (sample)}
                <button class:active={selectedSample === sample} aria-current={selectedSample === sample ? 'true' : undefined}
                        onclick={() => selectedSample = sample}>{sample}</button>
            {/each}
        </nav>
    {/if}

    <div class="root">
        <div class="demo-viewer m-4">
            {#if status === TabState.Base}
                <BaseViewers selected={selectedSample}/>
            {:else if status === TabState.Volume}
                {#key selectedSample}
                    <VolumeViewer resources={resources[selectedSample]}
                                  autoload
                                  onscreenshot={demoScreenshot}/>
                {/key}
            {:else if status === TabState.Tile}
                <TileViewer autoload resources={[{type: ResourceType.VOLUME_TILED, url: '/examples/tile/5um_t_0_p_0_g_1/dataset.json'}]}
                            onscreenshot={demoScreenshot}/>
            {:else if status === TabState.Model}
                <Model resources={[astronautModel]} autoload baseURL={modelBaseURL} onscreenshot={demoScreenshot}/>
            {:else if status === TabState.Zoomable}
                {#key selectedSample}
                    {#await zoomableSamples[selectedSample]()}
                        <ViewerShell label="Zoomable image viewer" status="loading"/>
                    {:then resource}
                        <Zoomable resources={[resource]} autoload onscreenshot={demoScreenshot}/>
                    {:catch error}
                        <ViewerShell label="Zoomable image viewer" status="failed" error={error instanceof Error ? error.message : String(error)}/>
                    {/await}
                {/key}
            {:else if status === TabState.Map}
                <MapViewer/>
            {:else if status === TabState.DICOM}
                {#if !dicomFiles?.length}
                    <input type="file" onchange={e => dicomFiles = e.currentTarget.files} multiple webkitdirectory>
                {:else}
                    <DICOMLoader fileList={dicomFiles} loadcomplete={onLoadComplete}/>
                {/if}
            {:else if status === TabState.PDF}
                {#if !pdfFile}
                    <input type="file" onchange={e => pdfFile = e.currentTarget.files?.[0]}>
                {:else}
                    <PDFLoader file={pdfFile} upload={onUploadPDF}/>
                {/if}
            {/if}
        </div>
    </div>
</section>

{#if status !== TabState.Base && imageSources.length > 0}
    <section class="container images">
        {#each imageSources as imageSource}
            <img src={imageSource} alt="Saved screenshot"/>
        {/each}
    </section>
{/if}

<!--<div>-->
<!--    <h2>Test section</h2>-->

<!--    <div class="card bg-red-100">-->
<!--        <div class="card-body">1. Card</div>-->
<!--    </div>-->

<!--    <div class="k-card k-bg-red-100">-->
<!--        <div class="k-card-body">1. Card</div>-->
<!--    </div>-->

<!--    <div class="k:card k:bg-red-100">-->
<!--        <div class="k:card-body">1. Card</div>-->
<!--    </div>-->

<!--    <div class="bg-indigo-200 p-6">-->
<!--        Background color?-->
<!--    </div>-->

<!--    <div class="k-bg-indigo-200 k-p-6">-->
<!--        Background color?-->
<!--    </div>-->

<!--    <div class="k:bg-indigo-200 k:p-6">-->
<!--        Background color?-->
<!--    </div>-->
<!--</div>-->

<style>
    :global(body) {
        font-family: "Noto Sans", sans-serif;
    }

    :global(:where(button, input, select, textarea)) {
        font-family: inherit;
    }

    .categories, .category-group {
        display: flex;
        flex-wrap: wrap;
        gap: 0.25rem;
    }

    .category-group {
        align-items: baseline;
        margin-inline-end: 0.75rem;
    }

    .category-group > span {
        font-weight: 600;
        margin-inline-end: 0.25rem;
    }

    .categories + .categories {
        margin-block: 0.75rem;
    }

    .categories .active {
        font-weight: 600;
    }

    .root {
        display: flex;
        justify-content: center;
    }

    .demo-viewer {
        --viewer-min-height: 0px;
        --viewer-ratio: 4 / 3;
        width: min(90%, calc(75dvh * var(--viewer-ratio)));
    }

    .demo-viewer:has(:global([data-stacked])) {
        --viewer-ratio: 4 / 6;
    }

    .demo-viewer:not(:has(> :global(input[type="file"]))) {
        aspect-ratio: var(--viewer-ratio);
        contain: size;
        overflow: auto;
    }

    .demo-viewer > :global(:not(input)) {
        width: 100%;
        height: 100%;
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
