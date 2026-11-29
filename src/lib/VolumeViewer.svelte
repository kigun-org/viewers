<script lang="ts">
    import "./tailwind.css";

    import VolumeViewerComponent from "./volume/VolumeViewerComponent.svelte";
    import LoaderURL from "./volume/LoaderURL.svelte";
    import ErrorMessage from "./volume/ErrorMessage.svelte";
    import type {LoadedScene, VolumeProps} from "./volume/types";

    let {
        resources = [],
        clickToLoad = resources.some((r) => r.type === 'VOLUME'),
        startMaximized = resources.every((r) => r.type !== 'VOLUME'),
        screenshotCallback,
        mediaURL = ''
    }: VolumeProps = $props();

    const ViewerState = {
        Initialized: "Initialized",
        Loading: "Loading",
        Ready: "Ready",
        Error: "Error"
    } as const;

    type ViewerState = (typeof ViewerState)[keyof typeof ViewerState]
    let status = $state<ViewerState>(ViewerState.Initialized)
    let scene = $state.raw<LoadedScene>()
    let errorMessage = $state('')

    function resourcesLoaded(result: LoadedScene) {
        scene = result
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
    {:else if status === ViewerState.Ready && scene}
        <div class="k-relative k-h-full k-bg-base-200">
            <VolumeViewerComponent {scene} {startMaximized} {screenshotCallback}/>
        </div>
    {:else if status === ViewerState.Error}
        <div class="k-flex k-h-full k-flex-col k-items-center k-justify-center k-gap-2 k-p-8 k-bg-red-100">
            <ErrorMessage {errorMessage}/>
        </div>
    {/if}
</div>

<style></style>