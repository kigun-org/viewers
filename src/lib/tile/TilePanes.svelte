<script lang="ts">
    import ZoomIn from '@lucide/svelte/icons/zoom-in';
    import ZoomOut from '@lucide/svelte/icons/zoom-out';
    import { onMount } from 'svelte';
    import noSelect from 'neuroglancer/unstable/noselect.css?inline';
    import panelStyle from 'neuroglancer/unstable/rendered_data_panel.css?inline';
    import ViewerTooltip from '../four-pane/ViewerTooltip.svelte';
    import TileToolbar from './TileToolbar.svelte';
    import ViewerLayout from '../ui/ViewerLayout.svelte';
    import type { Dataset } from './dataset';
    import type { Pane, openVolume } from './renderer';
    import type { ScreenshotHandler } from '../types';

    let { dataset, volumeUrl, open, onready, onerror, onscreenshot }: {
        dataset: Dataset;
        volumeUrl: URL;
        open: typeof openVolume;
        onready: () => void;
        onerror: (message: string) => void;
        onscreenshot?: ScreenshotHandler;
    } = $props();

    const panes: Pane[] = ['3D', 'XY', 'XZ', 'YZ'];
    const sliceMeta = {
        XY: { axis: 2, coordinate: 'Z' },
        XZ: { axis: 1, coordinate: 'Y' },
        YZ: { axis: 0, coordinate: 'X' },
    };

    let surface = $state<HTMLDivElement>();
    const targets = {} as Record<Pane, HTMLDivElement>;
    let viewer = $state.raw<ReturnType<typeof openVolume>>();
    let streaming = $state(true);
    let visiblePanes = $state.raw<readonly string[]>(panes);
    let position = $state<number[]>([]);
    let range = $state<[number, number]>([0, 255]);

    onMount(() => {
        try {
            range = [...dataset.range];
            const renderer = open(surface!, targets, dataset, volumeUrl, coords => position = coords,
                onerror, pending => streaming = pending);
            viewer = renderer;
            onready();
            return () => {
                viewer = undefined;
                renderer.dispose();
            };
        } catch (cause) {
            onerror(cause instanceof Error ? cause.message : String(cause));
        }
    });

    $effect(() => viewer?.setVisiblePanes(visiblePanes));

    function changeContrast(input: HTMLInputElement, endpoint: 0 | 1) {
        const value = input.valueAsNumber;
        if (!input.validity.valid || !Number.isFinite(value) || value === range[1 - endpoint]) {
            input.value = String(range[endpoint]);
            return;
        }
        range[endpoint] = value;
        viewer?.setContrast(range);
    }
</script>

<svelte:element this={'style'}>{noSelect + panelStyle}</svelte:element>
{#snippet zoomButtons(pane: Pane)}
    <div class="tile-zoom">
        <ViewerTooltip label="Zoom out">
            <button type="button" class="btn btn-sm btn-square" aria-label="Zoom out" onclick={() => viewer?.zoom(pane, 1.25)}>
                <ZoomOut aria-hidden="true" />
            </button>
        </ViewerTooltip>
        <ViewerTooltip label="Zoom in">
            <button type="button" class="btn btn-sm btn-square" aria-label="Zoom in" onclick={() => viewer?.zoom(pane, 0.8)}>
                <ZoomIn aria-hidden="true" />
            </button>
        </ViewerTooltip>
    </div>
{/snippet}
<ViewerLayout {panes} bind:surface externalRenderer onlayout={visible => visiblePanes = visible}>
    {#snippet toolbar()}
        <TileToolbar {viewer} {streaming} {onscreenshot}>
            {#snippet contrast()}
                <label>Black
                    <input type="number" class="input input-sm w-full" min="0" max={2 ** dataset.bits - 1} step="1"
                        value={range[0]} onchange={event => changeContrast(event.currentTarget, 0)} />
                </label>
                <label>White
                    <input type="number" class="input input-sm w-full" min="0" max={2 ** dataset.bits - 1} step="1"
                        value={range[1]} onchange={event => changeContrast(event.currentTarget, 1)} />
                </label>
                <button type="button" class="btn btn-sm" onclick={() => {
                    range = [...dataset.range];
                    viewer?.setContrast(range);
                }}>Auto</button>
            {/snippet}
        </TileToolbar>
    {/snippet}

    {#snippet pane(name)}
        <div class="tile-input" data-tile-pane={name} bind:this={targets[name as Pane]}></div>
    {/snippet}

    {#snippet local(name)}
        {@const paneName = name as Pane}
        {#if paneName === '3D'}
            <div role="group" aria-label="3D controls">
                {@render zoomButtons(paneName)}
            </div>
        {:else}
            {@const { axis, coordinate } = sliceMeta[paneName]}
            {@const index = position[axis] ?? 0}
            <div class="tile-controls" role="group" aria-label={name + ' controls'}>
                {@render zoomButtons(paneName)}
                <div class="slice-slider">
                    <input type="range" class="range range-xs" aria-label={`${coordinate} slice`}
                           min="0" max={dataset.size[axis] - 1} step="1" value={index}
                           oninput={event => viewer?.setSlice(axis, event.currentTarget.valueAsNumber)} />
                </div>
            </div>
        {/if}
    {/snippet}
</ViewerLayout>

<style>
    .tile-input {
        width: 100%;
        height: 100%;
    }

    .tile-controls {
        display: grid;
        gap: 4px;
    }

    .tile-zoom {
        display: flex;
        justify-self: end;
        gap: 4px;
        pointer-events: auto;
    }

    .tile-controls .tile-zoom { margin-inline-end: 4px; }

    .tile-controls .slice-slider {
        pointer-events: auto;
    }
</style>
