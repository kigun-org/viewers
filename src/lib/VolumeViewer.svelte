<script lang="ts">
    import "./tailwind.css";

    import VolumeViewerComponent from "./volume/VolumeViewerComponent.svelte";
    import LoaderURL from "./volume/LoaderURL.svelte";
    import ErrorMessage from "./volume/ErrorMessage.svelte";
    import {type Resource, type ResourceParams, ResourceType, type VolumeProps} from "$lib/types.ts";

    let {
        resources = [],
        clickToLoad = resources.some((r) => r.type === ResourceType.VOLUME),
        startMaximized = resources.every((r) => r.type !== ResourceType.VOLUME),
        screenshotCallback,
        mediaURL = ''
    }: VolumeProps = $props();

    const ViewerState = {
        Initialized: "Initialized",
        Loading: "Loading",
        Ready: "Ready",
        Error: "Error"
    } as const;

    let status = $state(ViewerState.Initialized)

    let models: Resource[] = $state([])
    let volume: Resource | undefined = $state() // only one volume can currently be visualized

    let errorMessage: string | undefined = $state()

    function resourcesLoaded(_models: Resource[], _volume?: Resource) {
        models = _models.map((m) => {
            // Set default paramaters for MODEL if none are specified
            const defaultParams = {
                color: [0.8, 0.8, 1.0],
                opacity: 1.0,
            }

            if (m.params !== undefined && m.params !== null) {
                m.params = {...defaultParams, ...m.params}
            } else {
                m.params = defaultParams
            }
            return m
        })

        if (_volume) {
            // Set default paramaters for VOLUME if none are specified
            let defaultParams: ResourceParams = {
                window: 4000,
                level: 1000,
                color_transfer: [ // intensity, R (0-1), G, B
                    // CT-Bone preset:
                    // [363.0, 0.73, 0.25, 0.3],
                    // [1020.0, 0.9, 0.81, 0.55],
                    // [3450.0, 1.0, 1.0, 1.0]
                    [363.0, 0.83, 0.55, 0.6],
                    [820.0, 1.0, 0.91, 0.75],
                    [3450.0, 1.0, 1.0, 1.0]
                ],
                piecewise: [ // intensity, opacity (0-1)
                    [363.0, 0],
                    [1020.0, 0.72],
                    [3450.0, 0.71]
                ],
                shading: true,
                ambient: 0.1,
                diffuse: 0.9,
                specular: 0.2,
                specular_power: 10.0
            }

            const filename = _volume.url.toLowerCase()
            if (filename.endsWith('.tif') || filename.endsWith('.tiff')) {
                // Histology stack default parameters (for RGB volumes with a black background)
                defaultParams = {
                    window: 255,
                    level: 127.5,
                    color_transfer: [
                        // intensity, R (0-1), G, B
                    ],
                    piecewise: [
                        // intensity, opacity (0-1)
                        [25.0, 0.0],
                        [100.0, 0.01],
                        [255.0, 0.3]
                    ],
                    shading: false
                }
            }

            if (_volume.params !== undefined && _volume.params !== null) {
                _volume.params = {...defaultParams, ..._volume.params}
            } else {
                _volume.params = defaultParams
            }
        }
        volume = _volume

        status = ViewerState.Ready
    }

    function handleError(message: string) {
        console.error(message)
        errorMessage = message
        status = ViewerState.Error
    }

    function loadResources() {
        status = ViewerState.Loading
    }


    function fitToWindow() {
        // viewer.resetCamera()
    }

    function toggleMenu() {
        // menuVisible = !menuVisible
    }

    function screenshot() {
        // if (screenshotCallback) {
        //     viewer.screenshot(screenshotCallback)
        // }
    }

    // svelte-ignore state_referenced_locally
    if (!clickToLoad) {
        loadResources()
    }
</script>

<div class="viewers" style="width: 100%; aspect-ratio: 4 / 3">
    {#if status === ViewerState.Initialized}
        <div class="k-hidden md:k-flex k-h-full k-flex-col k-items-center k-justify-center k-gap-2 k-bg-blue-100">
            <button class="k-flex k-btn k-btn-lg k-btn-outline" onclick={loadResources}>
                <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none"
                     stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"
                     class="icon icon-tabler icons-tabler-outline icon-tabler-download">
                    <path stroke="none" d="M0 0h24v24H0z" fill="none"/>
                    <path d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2 -2v-2"/>
                    <path d="M7 11l5 5l5 -5"/>
                    <path d="M12 4l0 12"/>
                </svg>
                <span>Click to load data</span>
            </button>
        </div>
        <div class="k-flex md:k-hidden k-h-full k-flex-col k-items-center k-justify-center k-bg-blue-100">
            <p class="k-text-xl k-text-center k-p-8">
                Display too small for 3D viewer.<br>
                Please view this page on a larger screen.
            </p>
        </div>
    {:else if status === ViewerState.Loading}
        <div class="k-flex k-h-full k-flex-col k-items-center k-justify-center k-gap-2 k-bg-blue-100">
            <LoaderURL {resources} {mediaURL} complete={resourcesLoaded} error={handleError}/>
        </div>
    {:else if status === ViewerState.Ready}
        <div class="k-relative k-h-full k-bg-base-200">
            <VolumeViewerComponent bind:models={models} bind:volume={volume} {startMaximized} {screenshotCallback}/>
        </div>
    {:else if status === ViewerState.Error}
        <div class="k-flex k-h-full k-flex-col k-items-center k-justify-center k-gap-2 k-p-8 k-bg-red-100">
            <ErrorMessage {errorMessage}/>
        </div>
    {/if}
</div>

<style></style>