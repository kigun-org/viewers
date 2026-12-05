<script lang="ts">
    import type { Snippet } from 'svelte';
    import Camera from '@lucide/svelte/icons/camera';
    import Contrast from '@lucide/svelte/icons/contrast';
    import List from '@lucide/svelte/icons/list';
    import MapPin from '@lucide/svelte/icons/map-pin';
    import Focus from '@lucide/svelte/icons/focus';
    import ZoomIn from '@lucide/svelte/icons/zoom-in';
    import ZoomOut from '@lucide/svelte/icons/zoom-out';
    import ViewerTooltip from '../four-pane/ViewerTooltip.svelte';
    import ViewerPanelButton from '../four-pane/ViewerPanelButton.svelte';

    let {loading = false, streaming = false, zoomIn, zoomOut, disableZoomIn, disableZoomOut, resetWindowLevel, resetCamera, objects, annotations, additional, capture}: {
        loading?: boolean;
        streaming?: boolean;
        zoomIn?: () => void;
        zoomOut?: () => void;
        disableZoomIn?: boolean;
        disableZoomOut?: boolean;
        resetWindowLevel?: () => void;
        resetCamera?: () => void;
        objects?: Snippet;
        annotations?: Snippet;
        additional?: Snippet;
        capture?: () => void | Promise<void>;
    } = $props();
    let capturing = $state(false);
    let captureError = $state('');
    const id = $props.id();
    let open = $state<Record<string, boolean>>({});
    let panels = $derived([
        {label: 'Objects', icon: List, content: objects},
        {label: 'Annotations', icon: MapPin, content: annotations},
    ].filter(panel => panel.content));

    async function saveScreenshot() {
        if (!capture || capturing) return;
        capturing = true;
        captureError = '';
        try {
            await capture();
        } catch (cause) {
            captureError = cause instanceof Error && cause.message ? cause.message : 'Could not save screenshot.';
        } finally {
            capturing = false;
        }
    }
</script>

<div class="viewer-toolbar border-b border-base-300" role="group" aria-label="Viewer controls">
    {#if loading || streaming}
        <span role="status">
            <span class="loading loading-spinner loading-sm" aria-hidden="true"></span>
            <span class="sr-only">{loading ? 'Loading data…' : 'Loading tiles…'}</span>
        </span>
    {/if}
    {#if zoomOut || zoomIn || resetWindowLevel || resetCamera}
        <div class="toolbar-group">
            {#if zoomOut}
                <ViewerTooltip label="Zoom out">
                    <button type="button" class="btn btn-sm btn-square" aria-label="Zoom out" disabled={loading || disableZoomOut} onclick={zoomOut}>
                        <ZoomOut aria-hidden="true" />
                    </button>
                </ViewerTooltip>
            {/if}
            {#if zoomIn}
                <ViewerTooltip label="Zoom in">
                    <button type="button" class="btn btn-sm btn-square" aria-label="Zoom in" disabled={loading || disableZoomIn} onclick={zoomIn}>
                        <ZoomIn aria-hidden="true" />
                    </button>
                </ViewerTooltip>
            {/if}
            {#if resetWindowLevel}
                <ViewerTooltip label="Reset window/level">
                    <button type="button" class="btn btn-sm btn-square" aria-label="Reset window/level" disabled={loading} onclick={resetWindowLevel}>
                        <Contrast aria-hidden="true" />
                    </button>
                </ViewerTooltip>
            {/if}
            {#if resetCamera}
                <ViewerTooltip label="Reset camera">
                    <button type="button" class="btn btn-sm btn-square" aria-label="Reset camera" disabled={loading} onclick={resetCamera}>
                        <Focus aria-hidden="true" />
                    </button>
                </ViewerTooltip>
            {/if}
        </div>
    {/if}
    {#if panels.length || additional}
        <div class="toolbar-group toolbar-panels">
            {#each panels as {label, icon} (label)}
                <ViewerPanelButton {label} {icon} panelId={id + label} disabled={loading} bind:open={open[label]}/>
            {/each}
            {@render additional?.()}
            {#if !loading && panels.length}
                <div class="panel-stack">
                    {#each panels as {label, content} (label)}
                        <fieldset id={id + label} class="options-panel fieldset rounded-box border border-base-300 bg-base-100/80 p-4 shadow-md"
                                  aria-label={label} hidden={!open[label]}>
                            {@render content?.()}
                        </fieldset>
                    {/each}
                </div>
            {/if}
        </div>
    {/if}
    {#if captureError}<span class="viewer-action-error alert alert-error" role="alert">{captureError}</span>{/if}
    {#if capture}
        <ViewerTooltip label="Save screenshot">
            <button type="button" class="btn btn-primary btn-sm btn-square" aria-label="Save screenshot" onclick={saveScreenshot} disabled={loading || capturing}>
                <Camera aria-hidden="true" />
            </button>
        </ViewerTooltip>
    {/if}
</div>
