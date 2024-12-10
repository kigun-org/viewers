<script lang="ts">
    import vtkXMLPolyDataReader from "@kitware/vtk.js/IO/XML/XMLPolyDataReader.js";
    import vtkSTLReader from "@kitware/vtk.js/IO/Geometry/STLReader.js";
    import vtkPLYReader from "@kitware/vtk.js/IO/Geometry/PLYReader.js";

    let {urls, clickToLoad = true, onready}: {
        urls: string[],
        clickToLoad?: boolean,
        onready: (data: Object[]) => void
    } = $props();

    let resources = $state(urls.map(url => {
        return {url, lengthComputable: false, loaded: 0, total: 0}
    }))
    let resourcesLoaded = $state(0)

    enum ViewerState { Initialized, Loading, Error }

    let status = $state(ViewerState.Initialized)

    let errorMessage = $state(undefined)

    function loadModels() {
        status = ViewerState.Loading
        resources.forEach(t => download(t))
    }


    function progress({loaded, total}) {
        return Math.round(loaded / total * 100);
    }

    function download(resource) {
        resource.task = fetch(resource.url)
            .then((response) => {
                if (!response.ok) {
                    throw new Error(`Could not download file "${response.url}": ${response.status} ${response.statusText}`)
                }

                if (response.headers.has('content-length')) {
                    resource.total = parseInt(response.headers.get('content-length'))
                }

                resource.lengthComputable = resource.total > 0
                resource.loaded = 0;

                const reader = response.body.getReader();
                return new ReadableStream({
                    start(controller) {
                        return pump()

                        function pump() {
                            return reader.read().then(({done, value}) => {
                                if (done) {
                                    controller.close()
                                    return
                                } else {
                                    resource.loaded += value.length
                                }
                                controller.enqueue(value)
                                return pump()
                            })
                        }
                    },
                });
            })
            .then((stream) => new Response(stream))
            .then((response) => response.arrayBuffer())
            .then((arrayBuffer) => {
                const fileName = <string>resource.url.split('/').pop()
                const fileExtension = <string>fileName.split('.').pop()

                let reader
                if (fileExtension === 'stl') {
                    reader = vtkSTLReader.newInstance()
                } else if (fileExtension === 'ply') {
                    reader = vtkPLYReader.newInstance()
                } else if (fileExtension === 'vtp') {
                    reader = vtkXMLPolyDataReader.newInstance()
                } else {
                    console.error("Unsupported file format.")
                    return
                }

                try {
                    reader.parseAsArrayBuffer(arrayBuffer)
                } catch (error) {
                    console.error(error)
                    return
                }

                resource.data = reader
                resourcesLoaded += 1
            })
            .catch((error) => {
                status = ViewerState.Error
                errorMessage = error
            })
    }

    $effect(() => {
        if (resourcesLoaded === resources.length) {
            onready(resources.map(t => t.data))
        }
    })

    if (!clickToLoad) {
        loadModels()
    }
</script>

<div class="loader-container" class:error={status === ViewerState.Error}>
    {#if status === ViewerState.Initialized}
        <div>
            <button class="k-btn k-btn-lg k-btn-outline" onclick={loadModels}>
                <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none"
                     stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2 -2v-2"/>
                    <path d="M7 11l5 5l5 -5"/>
                    <path d="M12 4l0 12"/>
                </svg>
                Click to load data
            </button>
        </div>
    {:else if status === ViewerState.Loading}
        <div class="loading">
            <div class="k-text-lg">Loading data</div>
            {#each resources as resource}
                {#if !resource.lengthComputable}
                    <progress class="k-progress k-w-56" aria-label="Downloading..."></progress>
                {:else}
                    <progress class="k-progress k-w-56" aria-label="Downloading..."
                              value={progress(resource)} max="100"></progress>
                {/if}
            {/each}
        </div>
    {:else if status === ViewerState.Error}
        <div>
            <div role="alert" class="k-alert k-alert-error">
                <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none"
                     stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path stroke="none" d="M0 0h24v24H0z" fill="none"/>
                    <path d="M12 9v4"/>
                    <path d="M10.363 3.591l-8.106 13.534a1.914 1.914 0 0 0 1.636 2.871h16.214a1.914 1.914 0 0 0 1.636 -2.87l-8.106 -13.536a1.914 1.914 0 0 0 -3.274 0z"/>
                    <path d="M12 16h.01"/>
                </svg>
                <span>
                    Error. Please reload the page.<br>
                    {errorMessage}
                </span>
            </div>
        </div>

<!--        <div class="k-bg-error k-text-error">-->
<!--            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none"-->
<!--                 stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"-->
<!--                 class="icon icon-tabler icons-tabler-outline icon-tabler-alert-triangle">-->
<!--                <path stroke="none" d="M0 0h24v24H0z" fill="none"/>-->
<!--                <path d="M12 9v4"/>-->
<!--                <path d="M10.363 3.591l-8.106 13.534a1.914 1.914 0 0 0 1.636 2.871h16.214a1.914 1.914 0 0 0 1.636 -2.87l-8.106 -13.536a1.914 1.914 0 0 0 -3.274 0z"/>-->
<!--                <path d="M12 16h.01"/>-->
<!--            </svg>-->
<!--            <h1>Error</h1>-->
<!--            <p>{errorMessage}</p>-->
<!--        </div>-->
    {/if}
</div>

<style>
    .loader-container {
        display: flex;
        justify-content: center;
        align-items: center;
        height: 100%;
    }

    .loader-container .error {
        background-color: var(--bs-danger-bg-subtle);
    }

    .loader-container > * {
        display: flex;
        flex-direction: column;
        gap: 1rem;
        align-items: center;
        padding: 1rem;
    }
</style>