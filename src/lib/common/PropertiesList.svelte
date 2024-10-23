<script lang="ts">
    let { models } : { models: Object[] } = $props()

    function generateRGBColor(params) {
        return `rgba(${params.color[0] * 255}, ${params.color[1] * 255}, ${params.color[2] * 255}, ${params.opacity})`
    }
</script>

<div class="overlay-menu">
    {#each models as model, index}
        <div class="item">
            <label>
                <input type="checkbox" bind:checked={model.visible}>
                <span>
                    <i class="bi bi-circle-fill" style="color: {generateRGBColor(model.params)}"></i>
                    Model {index+1}
                </span>
            </label>
            <div style="margin-left: 1.85rem">
                <label>
                    <span>Show texture</span>
                    <input type="checkbox">
                </label>
                <label>
                    <span>Opacity</span>
                    <input type="range">
                </label>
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

        padding: 0.5rem 1rem;

        background-color: rgba(var(--bs-light-rgb), 0.9);
    }

    .overlay-menu div, .overlay-menu label {
        user-select: none;
    }

    label {
        display: flex;
        align-items: center;
        gap: 1rem;
    }

    label i {
        color: linear-gradient(180deg, red, blue);
    }

    input[type=range] {
        width: 7rem;
    }
</style>