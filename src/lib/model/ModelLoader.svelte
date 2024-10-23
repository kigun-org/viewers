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
        <button class="btn" onclick={loadModels}>
            <i class="bi bi-download fs-1"></i>
            <h1>Click to load data</h1>
        </button>
    {:else if status === ViewerState.Loading}
        <div class="loading">
            <h1>Loading data</h1>
            {#each resources as resource}
                {#if !resource.lengthComputable || progress(resource) === 100}
                    <div class="progress" role="progressbar" aria-label="Downloading...">
                        <div class="progress-bar progress-bar-striped progress-bar-animated w-100"></div>
                    </div>
                {:else}
                    <div class="progress" role="progressbar"
                         aria-label="Downloading..." aria-valuemax="100" aria-valuemin="0"
                         aria-valuenow={progress(resource)}>
                        <div class="progress-bar" style={`width: ${progress(resource)}%`}>{progress(resource)}%</div>
                    </div>
                {/if}
            {/each}
        </div>
    {:else if status === ViewerState.Error}
        <div class="error">
            <h1 class="text-danger">
                <i class="bi bi-exclamation-triangle me-2"></i>
                Error
            </h1>
            <p class="text-danger-emphasis">{errorMessage}</p>
        </div>
    {/if}
</div>

<style>
    .loader-container {
        display: flex;
        justify-content: center;
        align-items: center;
        height: 100%;
    }

    .loader-container.error {
        background-color: var(--bs-danger-bg-subtle);
    }

    .loader-container > * {
        display: flex;
        flex-direction: column;
        gap: 1rem;
        align-items: center;
        padding: 1rem;
    }

    .loader-container > button {
        padding: 5rem;
        cursor: pointer;
    }

    .progress {
        width: 20rem;
        height: 1rem;
    }
</style>