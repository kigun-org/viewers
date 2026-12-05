<script lang="ts">
    import type {Annotation, AnnotationCallbacks, ScreenshotHandler, ZoomableResource} from '$lib/types';
    import {getSingleResource} from './ui/resourceInput';
    import ViewerShell from '$lib/ui/ViewerShell.svelte';
    import {createRendererSession} from '$lib/ui/rendererSession.svelte';
    import ViewerLayout from '$lib/ui/ViewerLayout.svelte';
    import ViewerControls from '$lib/ui/ViewerControls.svelte';
    import ZoomableViewer from '$lib/zoomable/ZoomableViewer.svelte';
    import AnnotationPanel from '$lib/annotations/AnnotationPanel.svelte';
    import {createAnnotations} from '$lib/annotations/annotations.svelte';

    interface Props extends AnnotationCallbacks<ZoomableResource> {
        resources: readonly ZoomableResource[];
        autoload?: boolean;
        onscreenshot?: ScreenshotHandler;
    }

    let {resources, autoload = false, ...callbacks}: Props = $props();
    let {resource, error: inputError} = $derived(getSingleResource(resources, 'IMAGE_TILED'));
    const getSession = createRendererSession(() => resource, () => autoload);
    let session = $derived(getSession());
    let viewer: ZoomableViewer | undefined = $state();
    let streaming = $state(false);

    let visible = $state(true);
    let editing = $state(false);
    let drawing = $state<'polygon' | 'rectangle'>();
    let name = $state('');
    let selected = $state<Annotation['id']>();
    const annotations = createAnnotations(() => resource, () => callbacks, () => session.status === 'ready');
    let selectedAnnotation = $derived(annotations.items.find(item => item.id === selected));
    let canEdit = $derived(annotations.canCreate ||
        annotations.items.some(item => annotations.canUpdate(item) || annotations.canDelete(item)));

    $effect(() => {
        session;
        streaming = false;
        visible = true;
        editing = false;
        drawing = undefined;
        selected = undefined;
    });

    async function capture() {
        const opened = session;
        const capture = callbacks.onscreenshot;
        if (!capture || !viewer) return;
        const image = await viewer.screenshot();
        if (session === opened && session.status === 'ready') await capture(image);
    }

    function toggleVisible() {
        visible = !visible;
        if (!visible) {
            editing = false;
            drawing = undefined;
        }
    }

    function toggleEditing() {
        editing = !editing;
        if (!editing) drawing = undefined;
    }

    function toggleDrawing(tool: NonNullable<typeof drawing>) {
        if (drawing === tool) {
            drawing = undefined;
            return;
        }
        const label = prompt('Please enter annotation name', '');
        if (label !== null) {
            name = label.trim();
            drawing = tool;
        }
    }

    async function create(annotation: Annotation) {
        drawing = undefined;
        await annotations.create({...annotation, body: {value: name}});
    }

    async function remove(annotation: Annotation) {
        if (confirm('Are you sure you want to delete the annotation?')) {
            await annotations.delete(annotation);
        }
    }
</script>

{#snippet annotationPanel()}
    <AnnotationPanel {annotations} {visible} ontoggle={toggleVisible} {selected}>
        {#if canEdit}
            <button type="button" class="btn btn-sm" onclick={toggleEditing} disabled={annotations.busy}>
                {editing ? 'Done editing' : 'Edit annotations'}
            </button>
        {/if}
        {#if editing && annotations.canCreate}
            <button type="button" class="btn btn-sm" onclick={() => toggleDrawing('polygon')}
                    disabled={annotations.busy} aria-pressed={drawing === 'polygon'}>Add polygon</button>
            <button type="button" class="btn btn-sm" onclick={() => toggleDrawing('rectangle')}
                    disabled={annotations.busy} aria-pressed={drawing === 'rectangle'}>Add rectangle</button>
        {/if}
        {#if editing && selectedAnnotation && annotations.canDelete(selectedAnnotation)}
            <button type="button" class="btn btn-sm" onclick={() => selectedAnnotation && remove(selectedAnnotation)}
                    disabled={annotations.busy}>Delete selected</button>
        {/if}
    </AnnotationPanel>
{/snippet}

{#snippet controls(loading: boolean)}
    <ViewerControls {loading} {streaming}
        zoomIn={() => viewer?.zoomIn()}
        zoomOut={() => viewer?.zoomOut()}
        resetCamera={() => viewer?.fitToWindow()}
        annotations={annotations.available ? annotationPanel : undefined}
        capture={callbacks.onscreenshot ? capture : undefined}
    />
{/snippet}

<ViewerShell label={resource?.name || 'Zoomable image viewer'} status={session.status} error={inputError || session.error} onload={session.start} mountWhileLoading>
    {#snippet loadingToolbar()}{@render controls(true)}{/snippet}
    {#if resource}
        {#key session}
            {@const opened = session}
            {#snippet pane()}
                <ZoomableViewer bind:this={viewer} url={opened.url!} mpp={resource.params?.mpp}
                    annotations={annotations.items} {visible}
                    editing={editing && !annotations.busy}
                    drawing={visible && editing && !annotations.busy && annotations.canCreate ? drawing : undefined}
                    canUpdate={annotations.canUpdate} canDelete={annotations.canDelete}
                    onload={opened.ready} onerror={opened.fail}
                    onstreaming={pending => { if (session === opened) streaming = pending; }}
                    onselect={annotation => selected = annotation?.id}
                    oncreate={create} onupdate={annotations.update} ondelete={annotations.delete}
                />
            {/snippet}
            <ViewerLayout panes={['Image']} {pane}>
                {#snippet toolbar()}
                    {#if session.status === 'ready'}{@render controls(false)}{/if}
                {/snippet}
            </ViewerLayout>
        {/key}
    {/if}
</ViewerShell>
