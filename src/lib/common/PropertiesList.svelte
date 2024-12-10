<script lang="ts">
    let { models = $bindable() } : { models: Object[] } = $props()

    function generateModelColor(params) {
        if (!params.visible) {
            return 'transparent'
        } else if (params.showTexture) {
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
</script>

<div class="overlay-menu k-select-none k-m-2 k-p-2 k-flex k-flex-col k-gap-1">
    {#each models as model, index}
        <div class="item">
            <div class="k-form-control">
                <label class="k-label k-cursor-pointer">
                    <strong>Model {index+1}</strong>
                    <input type="checkbox" class="k-checkbox"
                           bind:checked={model.params.visible} />
                </label>
            </div>

            {#if model.params.visible}
                <div class="k-flex k-gap-2">
                    <div class="k-w-4 k-ml-1" style:background={generateModelColor(model.params)}></div>
                    <div class="k-flex-auto">
                        {#if model.params.hasTexture}
                            <div class="k-form-control">
                                <label class="k-label k-cursor-pointer">
                                    <span>Show colors</span>
                                    <input type="checkbox" class="k-checkbox k-checkbox-sm"
                                           bind:checked={model.params.showTexture} />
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
    .overlay-menu {
        position: absolute;
        top: 39px;
        right: 0;

        min-width: 16rem;

        background-color: oklch(var(--b1) / 0.8);
    }
    </style>