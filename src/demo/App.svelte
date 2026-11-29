<script lang="ts">
    import type vtkImageData from '@kitware/vtk.js/Common/DataModel/ImageData';
    import DICOMLoader from "$lib/loaders/dicom/DICOMLoader.svelte";
    import PDFLoader from "$lib/loaders/pdf/PDFLoader.svelte";
    import type {SceneResource, ModelResource, VolumeResource} from "$lib/volume/types";
    import VolumeViewer from "$lib/VolumeViewer.svelte";
    import MapViewer from "$lib/MapViewer.svelte";
    import {type Resource, ResourceType} from "$lib/types";
    import Model from "$lib/Model.svelte";
    import Zoomable from "$lib/Zoomable.svelte";

    const TabState = {
        Base: 'Base',
        Volume: 'Volume',
        Model: 'Model',
        Zoomable: 'Zoomable',
        Map: 'Map',
        DICOM: 'DICOM',
        PDF: 'PDF',
    } as const

    type TabState = (typeof TabState)[keyof typeof TabState]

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
        url: '/examples/20231125.nrrd'
    }

    let volume_fovS_resS: VolumeResource = {
        type: ResourceType.VOLUME,
        url: '/examples/sample.nrrd'
    }

    let volume_fosS_resL: VolumeResource = {
        type: ResourceType.VOLUME,
        // url: '/examples/20240413.nrrd'
        url: '/examples/20250704.nrrd'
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
            url: '/examples/histology/ileum stack no glitch transferred colour complete-2.tif',
            params: {
                // For a white background
                rgb: true,
                "piecewise": [
                    [353.0, 0.1],
                    [355.0, 0.0]
                ],
            }
        }
    ]

    let histology_ileum_tif: SceneResource[] = [
        {
            type: ResourceType.VOLUME,
            url: '/examples/histology/ileum stack no glitch transferred colour complete-1.tif',
            params: {
                rgb: true,
                "piecewise": [
                    [353.0, 0.1],
                    [355.0, 0.0]
                ],
            }
        }
    ]

    let histology_ileum_nrrd: SceneResource[] = [
        {
            type: ResourceType.VOLUME,
            url: '/examples/histology/ileum stack no glitch transferred colour complete-1.nrrd',
            params: {
                rgb: true,
                "piecewise": [
                    [353.0, 0.1],
                    [355.0, 0.0]
                ],

            }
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

    let selectedResources: SceneResource[] | undefined = $state()

    let resources: Record<string, SceneResource[]> = {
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

    let astronautModel = {
        type: ResourceType.MODEL_AR,
        url: "/examples/ar_models/Astronaut.glb",
        poster: "/examples/ar_models/poster-astronaut.webp",
    }

    const astronautAnnotations = [
        {
            id: '97d01785-bdc3-46ec-94d6-c03700c72d7c',
            motivation: 'identifying',
            body: {
                value: 'Red button (Left)',
            },
            target: {
                annotation: '97d01785-bdc3-46ec-94d6-c03700c72d7c',
            },
            selector: {
                name: "hotspot-3bdd52",
                normal: "0.3864358214576063m -0.09021018211493947m 0.9178940455941387m",
                position: "0.08937780721139463m 1.0173215524846315m 0.2914257067588304m"
            },
            creator: {
                id: 'mihai',
                name: 'Mihai'
            },
            created: new Date('2023-08-23T10:30:00Z')
        }
    ]

    let armstrongModel = {
        type: ResourceType.MODEL_AR,
        url: "/examples/ar_models/NeilArmstrong.glb",
        poster: "/examples/ar_models/NeilArmstrong.webp",
    }

    let gameModel = {
        type: ResourceType.MODEL_AR,
        url: "/examples/ar_models/ABeautifulGame.glb"
    }

    let wrongModelTypeResource = {
        type: ResourceType.MODEL_AR,
        url: '/examples/models/lower.stl'
    }


    let histologyResource: Resource = {
        type: ResourceType.ZOOMABLE,
        url: '/examples/dzi/histology.dzi',
        params: {
            mpp: 0.22044397416396622,
            annotations: [
                {
                    id: '97d01785-bdc3-46ec-94d6-c03700c72d7c',
                    bodies: [
                        {
                            id: '5883e985-5b62-412b-b114-471b8b77c48d',
                            annotation: '97d01785-bdc3-46ec-94d6-c03700c72d7c',
                            purpose: 'commenting',
                            value: 'This is an interesting area!',
                            creator: {
                                id: 'aboutgeo',
                                name: 'Rainer'
                            },
                            created: new Date('2023-08-23T10:30:00Z')
                        }
                    ],
                    target: {
                        annotation: '97d01785-bdc3-46ec-94d6-c03700c72d7c',
                        selector: {
                            type: 'RECTANGLE',
                            geometry: {
                                x: 1,
                                y: 1,
                                w: 500,
                                h: 500
                            }
                        },
                        creator: {
                            id: 'aboutgeo',
                            name: 'Rainer'
                        },
                        created: new Date('2023-08-23T10:30:00Z')
                    }
                }
            ]
        }
    }

    let artResource: Resource = {
        type: ResourceType.ZOOMABLE,
        url: '/examples/dzi/woman_with_a_parasol_-_madame_monet_and_her_son_1983.1.29.dzi',
        params: {
            annotations: [
                {
                    "id": "361bc029-f309-4718-bfdb-985e688dcfb9",
                    "bodies": [
                        {"value": "Woman"}
                    ],
                    "target": {
                        "annotation": "361bc029-f309-4718-bfdb-985e688dcfb9",
                        "selector": {
                            "type": "RECTANGLE",
                            "geometry": {
                                "bounds": {
                                    "minX": 1813.271887159533,
                                    "minY": 654.3771887159534,
                                    "maxX": 2070.2679961089493,
                                    "maxY": 933.287694552529
                                },
                                "rot": 0,
                                "x": 1813.271887159533,
                                "y": 654.3771887159534,
                                "w": 256.99610894941634,
                                "h": 278.9105058365757
                            }
                        },
                        "creator": {
                            "isGuest": true,
                            "id": "3YM_Jpfd2YYhBst6GMTO"
                        },
                        "created": "2026-05-11T03:05:20.813Z"
                    }
                },
                {
                    "id": "81dcca6c-26e3-4746-ac7e-e58b919e232b",
                    "bodies": [
                        {"value": "Child"}
                    ],
                    "target": {
                        "annotation": "81dcca6c-26e3-4746-ac7e-e58b919e232b",
                        "selector": {
                            "type": "RECTANGLE",
                            "geometry": {
                                "bounds": {
                                    "minX": 809.1940661478599,
                                    "minY": 2256.120379377432,
                                    "maxX": 992.478112840467,
                                    "maxY": 2407.528939688716
                                },
                                "rot": 0,
                                "x": 809.1940661478599,
                                "y": 2256.120379377432,
                                "w": 183.28404669260715,
                                "h": 151.40856031128396
                            }
                        },
                        "creator": {
                            "isGuest": true,
                            "id": "3YM_Jpfd2YYhBst6GMTO"
                        },
                        "created": "2026-05-11T03:05:25.485Z"
                    }
                }
            ]
        }
    }


    let selectedSlide: Resource | Promise<Resource> | undefined = $state.raw()

    const zoomableSamples = {
        'Woman with a Parasol': () => artResource,
        'M29 Lung': () => loadSlideResource('M29_Lung'),
        'M25 Palatine tonsil': () => loadSlideResource('M25_Palatine_tonsil'),
    }

    async function loadSlideResource(stem: string): Promise<Resource> {
        const response = await fetch(`/examples/dzi/${stem}.json`)
        if (!response.ok) throw new Error(`Could not load ${stem}.json (HTTP ${response.status})`)
        return response.json()
    }

    let dicomFiles = $state<FileList | null>(null)

    let pdfFile: File | undefined = $state(undefined)

    let imageSources: string[] = $state([])

    function demoScreenshot(imageBlob: Blob) {
        return new Promise<boolean>((resolve, reject) => {
            setTimeout(() => {
                imageSources = [...imageSources, URL.createObjectURL(imageBlob)]
                resolve(true)
            }, 500)
        })
    }

    function demoAnnotation(annotations: {}[]) {
        return new Promise<{}[]>(resolve => {
            console.log('saving', annotations)
            setTimeout(() => {
                resolve(annotations)
            }, 1000)
        })
    }


    function onLoadComplete(image: vtkImageData) {
        console.log(image)
    }

    function onUploadPDF(files: File[], progressCallback) {
        console.log(files)
    }
</script>

<svelte:head>
    <title>Viewers Demo</title>
</svelte:head>

<!--<Slice {selectedResources} />-->

<section class="container">
    <h1 class="title mb-4">Viewers Demo</h1>

    <nav class="nav nav-tabs nav-fill">
        <button class="nav-link" aria-current="page" class:active={status === TabState.Base}
                onclick={() => status = TabState.Base}>
            Base
        </button>
        <button class="nav-link" class:active={status === TabState.Volume}
                onclick={() => { status = TabState.Volume; selectedResources = undefined }}>
            Volume
        </button>
        <button class="nav-link" class:active={status === TabState.Model}
                onclick={() => status = TabState.Model}>
            Model
        </button>
        <button class="nav-link" class:active={status === TabState.Zoomable}
                onclick={() => { status = TabState.Zoomable; selectedSlide = undefined }}>
            Zoomable
        </button>
        <button class="nav-link" class:active={status === TabState.Map}
                onclick={() => status = TabState.Map}>
            Map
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
                {#if selectedResources}
                    <VolumeViewer resources={selectedResources}
                                  clickToLoad={false}
                                  screenshotCallback={demoScreenshot}/>
                {:else}
                    <div class="d-flex flex-wrap gap-2">
                        {#each Object.keys(resources) as r}
                            <button class="btn btn-outline-primary" class:btn-outline-danger={r.startsWith('err_')}
                                    onclick={() => selectedResources = resources[r]}>{r}</button>
                        {/each}
                    </div>
                {/if}
            {:else if status === TabState.Model}
                <Model resource={astronautModel}
                       baseURL={modelBaseURL}
                       screenshotCallback={demoScreenshot}
                       initialAnnotations={astronautAnnotations}/>
<!--                <Model resource={gameModel}-->
<!--                       baseURL={modelBaseURL}-->
<!--                       screenshotCallback={demoScreenshot}-->
<!--                       annotationCallback={demoAnnotation} />-->
<!--                <Model resource={armstrongModel}-->
<!--                       baseURL={modelBaseURL}-->
<!--                       screenshotCallback={demoScreenshot}-->
<!--                       annotationCallback={demoAnnotation}/>-->
            {:else if status === TabState.Zoomable}
                {#if selectedSlide}
                    {#await selectedSlide}
                        <p>Loading slide…</p>
                    {:then resource}
                        <Zoomable {resource} screenshotCallback={demoScreenshot}/>
                    {:catch error}
                        <p role="alert">{error.message}</p>
                    {/await}
                {:else}
                    <div class="d-flex flex-wrap gap-2">
                        {#each Object.entries(zoomableSamples) as [name, load]}
                            <button class="btn btn-outline-primary" onclick={() => selectedSlide = load()}>{name}</button>
                        {/each}
                    </div>
                {/if}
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
                    <input type="file" onchange={e => pdfFile = e.target.files[0]}>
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
