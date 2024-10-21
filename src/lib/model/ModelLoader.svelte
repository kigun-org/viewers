<script lang="ts">
    import vtkXMLPolyDataReader from "@kitware/vtk.js/IO/XML/XMLPolyDataReader.js";
    import vtkSTLReader from "@kitware/vtk.js/IO/Geometry/STLReader.js";

    let {urls, onready}: { urls: string[], onready: (data: Object[]) => void } = $props();

    let resources = $state(urls.map(url => {
        return {url, lengthComputable: false, loaded: 0, total: 0}
    }))
    let resourcesLoaded = $state(0)

    function progress({loaded, total}) {
        return Math.round(loaded / total * 100);
    }

    function download(resource) {
        resource.task = fetch(resource.url)
            .then((response) => {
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
    }

    $effect(() => {
        resources.forEach(t => download(t))
    })

    $effect(() => {
        if (resourcesLoaded === resources.length) {
            onready(resources.map(t => t.data))
        }
    })
</script>

<div class="loading">
    <h1>Loading data</h1>
    {#each resources as resource}
        {#if !resource.lengthComputable || progress(resource) === 100}
            <div class="progress" role="progressbar" aria-label="Downloading...">
                <div class="progress-bar progress-bar-striped progress-bar-animated w-100"></div>
            </div>
        {:else}
            <div class="progress" role="progressbar"
                 aria-label="Downloading..." aria-valuemax="100" aria-valuemin="0" aria-valuenow={progress(resource)}>
                <div class="progress-bar" style={`width: ${progress(resource)}%`}>{progress(resource)}%</div>
            </div>
        {/if}
    {/each}
</div>

<style>
    .loading {
        display: flex;
        flex-direction: column;
        gap: 1rem;
        align-items: center;
    }

    .progress {
        width: 20rem;
        height: 1rem;
    }
</style>