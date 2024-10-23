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

<div class="overlay-menu">
    {#each models as model, index}
        <div class="item">
            <div style:background={generateModelColor(model.params)}></div>
            <div>
                <label>
                    <input type="checkbox" bind:checked={model.params.visible}>
                    <strong>Model {index+1}</strong>
                </label>

                {#if model.params.visible}
                    {#if model.params.hasTexture}
                        <label>
                            <input type="checkbox" bind:checked={model.params.showTexture}>
                            <span>Show colors</span>
                        </label>
                    {/if}
                    <label>
                        <span>Opacity</span>
                        <input type="range" min="0" max="1.0" step="0.05" bind:value={model.params.opacity}>
                    </label>
                {/if}
            </div>
        </div>
    {/each}
</div>

<style>
    .overlay-menu {
        position: absolute;
        top: 39px;
        right: 0;
        margin: 0.5rem;

        display: flex;
        flex-direction: column;
        gap: 0.5em;

        padding: 0.5rem;
        min-width: 15rem;

        background-color: rgba(var(--bs-light-rgb), 0.9);
    }

    .overlay-menu div, .overlay-menu label {
        user-select: none;
    }

    .item {
        display: flex;
        gap: 0.75rem;
    }

    .item > *:first-child {
        padding: 0 0.35rem;
    }

    .item > *:nth-child(2) {
        display: flex;
        flex-direction: column;
        gap: 0.25rem;
    }

    label {
        display: flex;
        align-items: center;
        gap: 0.5rem;
    }

    input[type=range] {
        width: 8.5rem;
    }

    a {
        color: yellow;
    }
</style>