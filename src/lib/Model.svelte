<script lang="ts">
    import MapPinPlus from '@lucide/svelte/icons/map-pin-plus';
    import type {Annotation, AnnotationCallbacks, GLTFModelResource, ScreenshotHandler} from '$lib/types';
    import AnnotationPanel from '$lib/annotations/AnnotationPanel.svelte';
    import {createAnnotations} from '$lib/annotations/annotations.svelte';
    import ModelViewer from '$lib/model/ModelViewer.svelte';
    import ViewerControls from '$lib/ui/ViewerControls.svelte';
    import {createRendererSession} from '$lib/ui/rendererSession.svelte';
    import ViewerLayout from '$lib/ui/ViewerLayout.svelte';
    import ViewerShell from '$lib/ui/ViewerShell.svelte';
    import {getSingleResource} from '$lib/ui/resourceInput';

    interface Props extends AnnotationCallbacks<GLTFModelResource> {
        resources: readonly GLTFModelResource[];
        autoload?: boolean;
        onscreenshot?: ScreenshotHandler;
        baseURL?: string;
    }

    let {resources, autoload = false, baseURL, ...callbacks}: Props = $props();
    let {resource, error: inputError} = $derived(getSingleResource(resources, 'MODEL_GLTF'));
    const getSession = createRendererSession(() => resource, () => autoload);
    let session = $derived(getSession());
    let viewer: ModelViewer | undefined = $state();

    let visible = $state(true);
    let showLabels = $state(true);
    let placingPin = $state(false);
    const annotations = createAnnotations(() => resource, () => callbacks, () => session.status === 'ready');

    $effect(() => {
        session;
        visible = true;
        showLabels = true;
        placingPin = false;
    });

    function toggleVisible() {
        visible = !visible;
        if (!visible) placingPin = false;
    }

    async function create(annotation?: Annotation) {
        placingPin = false;
        if (annotation) await annotations.create(annotation);
    }

    async function capture() {
        const opened = session;
        const renderer = viewer;
        const capture = callbacks.onscreenshot;
        if (!capture || !renderer) return;
        const image = await renderer.screenshot();
        if (session === opened && viewer === renderer && session.status === 'ready') await capture(image);
    }
</script>

{#snippet annotationPanel()}
    <AnnotationPanel {annotations} {visible} ontoggle={toggleVisible} visibilityLabel="Show pins">
        {#snippet visibilityControls()}
            {#if annotations.items.length}
                <label class="fieldset-label">
                    <input type="checkbox" class="checkbox checkbox-sm" bind:checked={showLabels}/>
                    Show labels
                </label>
            {/if}
        {/snippet}
        {#if annotations.canCreate}
            <button type="button" class="btn btn-sm w-full" disabled={annotations.busy}
                    aria-pressed={placingPin} onclick={() => placingPin = !placingPin}>
                <MapPinPlus size={22} aria-hidden="true" /> Add pin
            </button>
        {/if}
    </AnnotationPanel>
{/snippet}

{#snippet controls(loading: boolean)}
    <ViewerControls {loading} resetCamera={() => viewer?.resetCamera()}
                    annotations={annotations.available ? annotationPanel : undefined}
                    capture={callbacks.onscreenshot ? capture : undefined}/>
{/snippet}

<ViewerShell label={resource?.name || '3D model viewer'} status={session.status} error={inputError || session.error} onload={session.start}
             poster={resource?.poster} mountWhileLoading>
    {#snippet loadingToolbar()}{@render controls(true)}{/snippet}
    {#if resource}
        {#key session}
            {@const opened = session}
            {#snippet pane()}
                <ModelViewer bind:this={viewer} modelURL={opened.url!} posterURL={resource.poster}
                             name={resource.name} {baseURL}
                             annotations={annotations.items} {visible} {showLabels}
                             placingPin={visible && placingPin && !annotations.busy && annotations.canCreate}
                             onload={opened.ready} onerror={opened.fail}
                             oncreate={annotation => session === opened && opened.status === 'ready' && create(annotation)}/>
            {/snippet}
            <ViewerLayout panes={['Model']} {pane}>
                {#snippet toolbar()}
                    {#if session.status === 'ready'}{@render controls(false)}{/if}
                {/snippet}
            </ViewerLayout>
        {/key}
    {/if}
</ViewerShell>
