<script lang="ts">
    import type {DisplayModel, DisplayVolume} from './types'

    let {models = $bindable(), volume = $bindable(), updateShift, updateClipPlane}: {
        models: DisplayModel[]
        volume?: DisplayVolume
        updateShift: (value: number) => void
        updateClipPlane: () => void
    } = $props()

    let shift = $state(0)

    function setShift(value: number) {
        shift = value
        updateShift(value)
    }

    function modelColor({params, showTexture}: DisplayModel) {
        if (showTexture) {
            return 'linear-gradient(red, orange, yellow, lime, cyan, blue)'
        }
        return `rgb(${params.color.map(channel => channel * 255).join(' ')})`
    }
</script>

<div class="objects">
    {#if volume}
        <div class="object">
            <label class="toggle">
                <strong>Volume</strong>
                <input type="checkbox" class="checkbox checkbox-sm" bind:checked={volume.visible} />
            </label>

            {#if volume.visible}
                <label class="slider">
                    <span>Opacity shift</span>
                    <input type="range" min="-2000" max="2000" class="range range-xs"
                           bind:value={() => shift, setShift} />
                </label>
                <label class="toggle">
                    <span>Cross-section</span>
                    <input class="checkbox checkbox-sm" type="checkbox" bind:checked={volume.clip.enabled} />
                </label>
                <input type="range" min={volume.clip.min} max={volume.clip.max} step="any"
                       class="range range-xs" aria-label="Cross-section position"
                       disabled={!volume.clip.enabled} bind:value={volume.clip.position} />
                <button type="button" class="btn btn-sm" disabled={!volume.clip.enabled}
                        onclick={updateClipPlane}>Normal to camera</button>
            {/if}
        </div>
    {/if}

    {#each models as model, index}
        <div class="object">
            <label class="toggle">
                <strong>Model {index + 1}</strong>
                <input type="checkbox" class="checkbox checkbox-sm" bind:checked={model.visible} />
            </label>

            {#if model.visible}
                <div class="model-properties" style:--model-color={modelColor(model)} style:--model-opacity={model.params.opacity}>
                    {#if model.hasTexture}
                        <label class="toggle">
                            <span>Show colors</span>
                            <input type="checkbox" class="checkbox checkbox-sm" bind:checked={model.showTexture} />
                        </label>
                    {/if}
                    <label class="slider">
                        <span>Opacity</span>
                        <input type="range" min="0" max="1" step="0.05" class="range range-xs"
                               bind:value={model.params.opacity} />
                    </label>
                </div>
            {/if}
        </div>
    {/each}
</div>

<style>
    .objects {
        display: grid;
        gap: .75rem;
    }

    .object,
    .model-properties,
    .slider {
        display: grid;
        gap: .5rem;
    }

    .toggle {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: .5rem;
        cursor: pointer;
    }

    .object input[type="range"] {
        width: 100%;
    }

    .model-properties {
        position: relative;
        padding-left: .875rem;
    }

    .model-properties::before {
        content: '';
        position: absolute;
        inset: 0 auto 0 0;
        width: .375rem;
        background: var(--model-color);
        opacity: var(--model-opacity);
    }
</style>
