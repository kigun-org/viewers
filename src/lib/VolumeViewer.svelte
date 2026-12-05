<script lang="ts">
    import {untrack} from 'svelte'
    import type {ViewerStatus} from './ui/ViewerFrame.svelte'
    import ViewerShell from './ui/ViewerShell.svelte'
    import VolumeViewerComponent from './volume/VolumeViewerComponent.svelte'
    import {deleteScene, loadScene, validateResources} from './volume/loadScene'
    import type {DownloadProgress} from './download'
    import type {LoadedScene, VolumeProps} from './volume/types'

    let {resources, autoload = false, startMaximized = false, onscreenshot, mediaURL = ''}: VolumeProps = $props()

    let source = $derived({
        resources: $state.snapshot(resources),
        mediaURL,
        request: {} as {controller?: AbortController, scene?: LoadedScene},
    })
    type Source = typeof source
    let validationError = $derived(validateResources(source.resources))
    let active = $state.raw<Source>()
    let scene = $state.raw<LoadedScene>()
    let progress = $state<DownloadProgress[]>([])
    let downloads = $derived(validationError ? [] : source.resources.map(({url}, i) => ({url: source.mediaURL + url, progress: progress[i]})))
    let loadStatus = $state<ViewerStatus>('waiting')
    let loadError = $state('')
    let status = $derived<ViewerStatus>(validationError ? 'failed' : active === source ? loadStatus : 'waiting')

    async function start(input: Source) {
        if (active === input || validationError) return
        active = input
        const request = new AbortController()
        input.request.controller = request
        scene = undefined
        loadStatus = 'loading'
        loadError = ''
        progress = []
        try {
            const result = await loadScene(input.resources, input.mediaURL, request.signal, (index, value) => {
                if (!request.signal.aborted && input === source) progress[index] = value
            })
            if (request.signal.aborted || input !== source) {
                deleteScene(result)
                return
            }
            input.request.scene = result
            scene = result
            loadStatus = 'ready'
        } catch (cause) {
            if (request.signal.aborted || input !== source) return
            request.abort()
            fail(cause)
        }
    }

    function fail(cause: unknown) {
        loadError = cause instanceof Error ? cause.message : String(cause)
        loadStatus = 'failed'
    }

    $effect(() => {
        const input = source
        return () => {
            input.request.controller?.abort()
            if (input.request.scene) deleteScene(input.request.scene)
            if (active === input) {
                active = undefined
                scene = undefined
            }
        }
    })
    $effect(() => {
        const input = source
        if (autoload) untrack(() => void start(input))
    })
</script>

<ViewerShell label="Volume viewer" {status} {downloads} error={validationError || loadError} onload={() => start(source)}>
    {#if scene}
        {#key source}
            <VolumeViewerComponent {scene} {startMaximized} {onscreenshot} onerror={fail} />
        {/key}
    {/if}
</ViewerShell>
