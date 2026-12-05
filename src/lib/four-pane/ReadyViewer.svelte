<script lang="ts">
    import ViewerControls from '../ui/ViewerControls.svelte';
    import ViewerLayout from '../ui/ViewerLayout.svelte';
    import PreviewImage from './PreviewImage.svelte';
    import type { LoadedPreview } from './previewResource';

    let {resources, layout, capture}: {
        resources: LoadedPreview[];
        layout: string;
        capture?: () => Promise<void>;
    } = $props();
    const views = ['3D', 'Axial', 'Coronal', 'Sagittal'];
    let hasVolume = $derived(resources.some(resource => resource.type === 'VOLUME'));
    let zoomable = $derived(resources.some(resource => resource.type === 'IMAGE_TILED'));
    let single = $derived(layout === 'single' || !hasVolume);
    let showLabels = $state(true);
    let showAnnotations = $state(true);
    let hidden = $state<boolean[]>([]);
    let zoom = $state(1);
    let windowWidth = $state(255);
    let level = $state(127.5);
    function resetWindowLevel() {
        windowWidth = 255;
        level = 127.5;
    }

</script>

{#snippet objects()}
    {#each resources as resource, i}
        <label class="fieldset-label"><input type="checkbox" class="checkbox checkbox-sm"
            checked={!hidden[i]} onchange={event => hidden[i] = !event.currentTarget.checked}/>{resource.name}</label>
    {/each}
    {#if hasVolume}
        <fieldset class="fieldset">
            <legend class="fieldset-legend">Volume display</legend>
            {#if !single}
                <label class="fieldset-label"><input type="checkbox" class="checkbox checkbox-sm"
                    bind:checked={showLabels}/> Show pane labels</label>
            {/if}
            <label>Zoom <input type="range" class="range range-xs" min="0.5" max="2" step="0.25" bind:value={zoom}/></label>
            <label>Window <input type="range" class="range range-xs" min="1" max="255" bind:value={windowWidth}/></label>
            <label>Level <input type="range" class="range range-xs" min="0" max="255" step="0.5" bind:value={level}/></label>
        </fieldset>
    {/if}
{/snippet}

{#snippet annotations()}
        <label class="fieldset-label"><input type="checkbox" class="checkbox checkbox-sm"
            bind:checked={showAnnotations}/> Show annotations</label>
        <ul>{#each resources as resource}{#if resource.annotation}<li>{resource.annotation}</li>{/if}{/each}</ul>
{/snippet}

{#snippet preview(tile: number)}
    <div class="preview" style:--zoom={zoom}>
        {#each resources as resource, i}
            {#if !hidden[i] && (tile === 0 || resource.type === 'VOLUME')}
                <div class="sample">
                    <PreviewImage {resource} {tile} {windowWidth} {level}/>
                    {#if showAnnotations && resource.annotation}<span>{resource.annotation}</span>{/if}
                </div>
            {/if}
        {/each}
    </div>
{/snippet}

<ViewerLayout panes={single ? ['Preview'] : views} {showLabels}>
    {#snippet toolbar()}
        <ViewerControls zoomIn={zoomable ? () => zoom += 0.25 : undefined}
            zoomOut={zoomable ? () => zoom -= 0.25 : undefined} disableZoomIn={zoom >= 2} disableZoomOut={zoom <= 0.5}
            resetCamera={() => zoom = 1} resetWindowLevel={hasVolume ? resetWindowLevel : undefined}
            objects={hasVolume || resources.length > 1 ? objects : undefined}
            annotations={resources.some(resource => resource.annotation) ? annotations : undefined} {capture}/>
    {/snippet}
    {#snippet pane(name)}{@render preview(single ? (hasVolume ? 1 : 0) : views.indexOf(name))}{/snippet}
</ViewerLayout>
