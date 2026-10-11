<script lang="ts">
    import vtkXMLPolyDataReader from "@kitware/vtk.js/IO/XML/XMLPolyDataReader.js";
    import vtkSTLReader from "@kitware/vtk.js/IO/Geometry/STLReader.js";
    import vtkPLYReader from "@kitware/vtk.js/IO/Geometry/PLYReader.js";

    import {convertNRRDtoItk} from "./nrrdUtils.js";
    import {convertItkToVtkImage} from "@kitware/vtk.js/Common/DataModel/ITKHelper.js";
    import {convertTIFFtoItk} from "./tiffUtils.js";
    import {onMount} from "svelte";
    import {isTiffVolume, normalizeVolumeRange} from "./displayRange.js";
    import type {Resource} from "$lib/types.ts";

    let {
        resources = $bindable([]),
        mediaURL = '',
        complete,
        error = (message: string) => { return }
    }: {
        resources: Resource[],
        mediaURL?: string,
        complete: (models: Resource[], volume?: Resource) => void,
        error?: (message: string) => void
    } = $props();

    let loading: boolean = $state(false)
    let resourcesLoaded: number = $state(0)
    let volumeLoading = false

    let progressBars: {} = $state({})

    let models: [] = []
    let volume: Object|undefined = undefined

    $effect(() => {
        if (loading && resourcesLoaded === resources.length) {
            complete(models, volume)
            loading = false
        }
    });

    function createProgressCallback(url: string) {
        progressBars[url] = {
            loaded: 0,
            total: null,
            lengthComputable: false
        }

        return (progressEvent: ProgressEvent) => {
            progressBars[url].lengthComputable = progressEvent.lengthComputable
            progressBars[url].loaded = progressEvent.loaded
            progressBars[url].total = progressEvent.total
        }
    }

    function progress({loaded, total}) {
        return Math.round(loaded / total * 100)
    }

    async function fetchData(url: string, progressCallback: (e: ProgressEvent) => void) {
        return fetch(url)
            .then((response) => {
                let total_length = 0
                let current_length = 0

                if (response.headers.has('content-length')) {
                    total_length = parseInt(response.headers.get('content-length'))
                }

                progressCallback(new ProgressEvent('loadstart', {
                    lengthComputable: total_length > 0,
                    loaded: 0,
                    total: total_length
                }))

                const reader = response.body.getReader();
                return new ReadableStream({
                    start(controller) {
                        function pump() {
                            return reader.read().then(({done, value}) => {
                                if (done) {
                                    controller.close()

                                    progressCallback(new ProgressEvent('loadend', {
                                        lengthComputable: total_length > 0,
                                        loaded: current_length,
                                        total: total_length
                                    }))

                                    return
                                } else {
                                    current_length += value.length

                                    progressCallback(new ProgressEvent('progress', {
                                        lengthComputable: total_length > 0,
                                        loaded: current_length,
                                        total: total_length
                                    }))
                                }
                                controller.enqueue(value)
                                return pump()
                            })
                        }

                        return pump()
                    },
                });
            })
            .then((stream) => new Response(stream))
            .then((response) => response.arrayBuffer())
    }

    function processModel(model_resource) {
        const progressCallback = createProgressCallback(model_resource.url)

        fetchData(mediaURL + model_resource.url, progressCallback)
            .then((arrayBuffer) => {
                const fileName = <string>model_resource.url.split('/').pop()
                const fileExtension = <string>fileName.split('.').pop()

                let reader: vtkSTLReader | vtkPLYReader | vtkXMLPolyDataReader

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
                } catch (err) {
                    error(`could not open resource (${err.name}).`)
                    return
                }

                model_resource.source = reader.getOutputData()
                model_resource.visible = true

                models.push(model_resource)
                resourcesLoaded++
            })
            .catch((err) => {
                error(`could not open resource (${err}).`)
            })
    }

    function processVolume(volume_resource) {
        if (volumeLoading) {
            error("Multiple volumes are not supported.")
            return
        }
        volumeLoading = true

        const progressCallback = createProgressCallback(volume_resource.url)

        fetchData(mediaURL + volume_resource.url, progressCallback)
            .then((arrayBuffer) => {
                return convertNRRDtoItk(arrayBuffer, progressCallback)
            })
            .then((itkImage) => {
                const convert = async (itkImage) => convertItkToVtkImage(itkImage)
                return convert(itkImage)
            })
            .then((vtkImage) => {
                volume_resource.source = vtkImage
                if (volume_resource.params?.normalize_range) {
                    volume_resource.params = normalizeVolumeRange(volume_resource.params, vtkImage.getPointData().getScalars().getRange())
                }

                volume = volume_resource
                resourcesLoaded++
            })
            .catch((err) => {
                error(`could not open resource (${err}).`)
            })
    }

    function processStack(volume_resource) {
        if (volumeLoading) {
            error("Multiple volumes are not supported.")
            return
        }
        volumeLoading = true

        const progressCallback = createProgressCallback(volume_resource.url)

        fetchData(mediaURL + volume_resource.url, progressCallback)
            .then((arrayBuffer) => {
                return convertTIFFtoItk(arrayBuffer, progressCallback)
            })
            .then((itkImage) => {
                // console.log(itkImage.imageType)
                const convert = async (itkImage) => convertItkToVtkImage(itkImage)
                return convert(itkImage)
            })
            .then((vtkImage) => {
                volume_resource.source = vtkImage
                if (volume_resource.params?.normalize_range) {
                    volume_resource.params = normalizeVolumeRange(volume_resource.params, vtkImage.getPointData().getScalars().getRange())
                }

                volume = volume_resource
                resourcesLoaded++
            })
            .catch((err) => {
                error(`could not open resource (${err}).`)
            })
    }

    onMount(() => {
        loading = true

        for (const resource of resources) {
            if (resource.type === "VOLUME") {
                if (isTiffVolume(resource.url)) {
                    processStack(resource)
                } else {
                    processVolume(resource)
                }
            } else if (resource.type === "MODEL") {
                processModel(resource)
            }
        }
    })
</script>

<div class="k-text-lg">Loading data</div>

{#each Object.values(progressBars) as progressBar}
    {#if !progressBar.lengthComputable}
        <progress class="k-progress k-w-56" aria-label="Downloading..."></progress>
    {:else}
        <progress class="k-progress k-w-56" aria-label="Downloading..."
                  value={progress(progressBar)} max="100">{progressBar.percent}%</progress>
    {/if}
{/each}
