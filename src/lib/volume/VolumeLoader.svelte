<script lang="ts">
    import {setPipelinesBaseUrl, nrrdReadImage} from "@itk-wasm/image-io";
    setPipelinesBaseUrl(import.meta.env.BASE_URL + "pipelines")

    let {url, onready}: { url: string[], onready: (data: Object) => void } = $props();

    let resource = $state({url, lengthComputable: false, loaded: 0, total: 0})
    let resourceLoaded = $state(false)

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
                return nrrdReadImage(new File([arrayBuffer], fileName))
            }).then(({couldRead, image}) => {
                if (!couldRead) {
                    console.error("Could not parse volume.")
                    return
                }

                resource.data = image
                resourceLoaded = true
            })
    }

    $effect(() => {
        download(resource)
    })

    $effect(() => {
        if (resourceLoaded) {
            onready(resource.data)
        }
    })
</script>

<div class="loading">
    <h1>Loading data</h1>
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