<script lang="ts">
    import vtkXMLPolyDataReader from '@kitware/vtk.js/IO/XML/XMLPolyDataReader.js'
    import vtkSTLReader from '@kitware/vtk.js/IO/Geometry/STLReader.js'
    import vtkPLYReader from '@kitware/vtk.js/IO/Geometry/PLYReader.js'
    import {onMount} from 'svelte'
    import {readVolume} from './readVolume'
    import type {LoadedModel, LoadedScene, ModelResource, SceneResource} from './types'

    let {resources, mediaURL = '', complete, error}: {
        resources: SceneResource[]
        mediaURL?: string
        complete: (scene: LoadedScene) => void
        error: (message: string) => void
    } = $props()

    let progressBars = $state<Record<string, {loaded: number, total: number}>>({})

    async function fetchData(url: string, signal: AbortSignal) {
        progressBars[url] = {loaded: 0, total: 0}
        const response = await fetch(mediaURL + url, {signal})
        if (!response.ok || !response.body) throw new Error(`Could not fetch ${url} (HTTP ${response.status}).`)
        const progress = progressBars[url]
        progress.total = Number(response.headers.get('content-length'))
        const stream = response.body.pipeThrough(new TransformStream<Uint8Array, Uint8Array>({
            transform(chunk, controller) {
                progress.loaded += chunk.byteLength
                controller.enqueue(chunk)
            },
        }))
        return new Response(stream).arrayBuffer()
    }

    function readModel(resource: ModelResource, bytes: ArrayBuffer): LoadedModel {
        const extension = resource.url.split('.').pop()
        let reader: vtkSTLReader | vtkPLYReader | vtkXMLPolyDataReader
        switch (extension) {
            case 'stl': reader = vtkSTLReader.newInstance(); break
            case 'ply': reader = vtkPLYReader.newInstance(); break
            case 'vtp': reader = vtkXMLPolyDataReader.newInstance(); break
            default: throw new Error('Unsupported model format: ' + resource.url)
        }
        try {
            reader.parseAsArrayBuffer(bytes)
            const source = reader.getOutputData<LoadedModel['source'] | null>()
            if (!source?.isA('vtkPolyData')) throw new Error('Could not read polygon data.')
            return {source, params: {color: [0.8, 0.8, 1], opacity: 1, ...resource.params}}
        } finally {
            reader.delete()
        }
    }

    onMount(() => {
        const controller = new AbortController()
        async function load() {
            if (resources.filter(resource => resource.type === 'VOLUME').length > 1) {
                error('Multiple volumes are not supported.')
                return
            }
            const scene: LoadedScene = {models: []}
            try {
                await Promise.all(resources.map(async resource => {
                    const bytes = await fetchData(resource.url, controller.signal)
                    if (resource.type === 'VOLUME') {
                        // Decoding in the ITK worker has indeterminate progress.
                        progressBars[resource.url].total = 0
                        scene.volume = await readVolume(resource, bytes)
                        progressBars[resource.url] = {loaded: 1, total: 1}
                    } else {
                        scene.models.push(readModel(resource, bytes))
                    }
                }))
                if (!controller.signal.aborted) complete(scene)
            } catch (cause) {
                if (controller.signal.aborted) return
                controller.abort()
                error(`could not open resource (${cause}).`)
            }
        }
        void load()
        return () => controller.abort()
    })
</script>

<div class="k-text-lg">Loading data</div>

{#each Object.values(progressBars) as progressBar}
    {#if !progressBar.total}
        <progress class="k-progress k-w-56" aria-label="Downloading..."></progress>
    {:else}
        <progress class="k-progress k-w-56" aria-label="Downloading..."
                  value={Math.round(100 * progressBar.loaded / progressBar.total)} max="100">{Math.round(100 * progressBar.loaded / progressBar.total)}%</progress>
    {/if}
{/each}
