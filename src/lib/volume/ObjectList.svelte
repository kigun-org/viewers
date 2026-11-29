<script lang="ts">
    import type {DisplayModel, DisplayVolume} from './types'

    let {
        models = $bindable(),
        volume = $bindable(),
        updateShift,
        updateClipPlane,
        visible = true
    }: {
        models: DisplayModel[]
        volume?: DisplayVolume
        updateShift: (value: number) => void
        updateClipPlane: () => void
        visible?: boolean
    } = $props();

    let shift = $state(0)

    function generateModelColor({visible, params, showTexture}: DisplayModel) {
        if (!visible) {
            return 'transparent'
        } else if (showTexture) {
            return `linear-gradient(rgba(255, 0, 0, ${params.opacity / 3}),
            rgba(255, 165, 0, ${params.opacity / 3}),
            rgba(255, 255, 0, ${params.opacity / 3}),
            rgba(165, 255, 0, ${params.opacity / 3}),
            rgba(0, 255, 0, ${params.opacity / 3}),
            rgba(0, 255, 165, ${params.opacity / 3}),
            rgba(0, 165, 255, ${params.opacity / 3}),
            rgba(0, 0, 255, ${params.opacity / 3}))`;
        } else {
            return `rgba(${params.color[0] * 255}, ${params.color[1] * 255}, ${params.color[2] * 255}, ${params.opacity})`
        }
    }

    function _updateShift(newValue: number) {
        shift = newValue
        updateShift(shift)
    }
</script>

<div class="k-absolute k-top-14 k-right-4 k-max-h-full k-overflow-y-scroll k-bg-base-200/90 k-w-64 k-p-2 k-b" class:k-hidden={!visible}>
    {#if volume && volume.clip}
        <div class:k-mb-4={volume.visible && models.length > 0}>
            <div class="k-form-control">
                <label class="k-label k-cursor-pointer">
                    <strong>Volume</strong>
                    <input type="checkbox" class="k-checkbox" bind:checked={volume.visible} />
                </label>
            </div>

            {#if volume.visible}
                <input type="range" min="-2000" max="2000" class="k-range k-range-sm"
                       bind:value={() => shift, _updateShift} disabled={!volume.visible} />

                <label class="k-label k-justify-start k-gap-3">
                    <input class="k-checkbox k-checkbox-sm" type="checkbox" disabled={!volume.visible}
                           bind:checked={volume.clip.enabled}>
                    <span>Cross-section</span>
                </label>

                <input type="range" min={volume.clip.min} max={volume.clip.max} class="k-range k-range-sm"
                       disabled={!volume.visible || !volume.clip.enabled}
                       bind:value={volume.clip.position} />

                <button class="k-btn k-btn-sm k-w-full k-mt-1" disabled={!volume.visible || !volume.clip.enabled}
                        onclick={updateClipPlane}>Normal to camera</button>
            {/if}
        </div>
    {/if}

    {#each models as model, index}
        <div class:k-mb-4={model.visible && index < models.length - 1}>
            <div class="k-form-control">
                <label class="k-label k-cursor-pointer">
                    <strong>Model {index+1}</strong>
                    <input type="checkbox" class="k-checkbox"
                           bind:checked={model.visible} />
                </label>
            </div>

            {#if model.visible}
                <div class="k-flex k-gap-2">
                    <div class="k-w-4 k-ml-1" style:background={generateModelColor(model)}></div>
                    <div class="k-flex-auto">
                        {#if model.hasTexture}
                            <div class="k-form-control">
                                <label class="k-label k-cursor-pointer">
                                    <span>Show colors</span>
                                    <input type="checkbox" class="k-checkbox k-checkbox-sm"
                                           bind:checked={model.showTexture} />
                                </label>
                            </div>
                        {/if}
                        <label class="k-label k-gap-3 k-justify-between w-100">
                            <span>Opacity</span>
                            <input type="range" min="0" max="1.0" step="0.05" class="k-range k-range-sm k-w-32" bind:value={model.params.opacity}>
                        </label>
                    </div>
                </div>
            {/if}
        </div>
    {/each}
</div>

<style>
    .k-absolute div, .k-absolute label {
        user-select: none;
    }
</style>