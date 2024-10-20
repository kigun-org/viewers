<script lang="ts">
    export let transparent: boolean = false
</script>

<div class="toolbar px-2 py-1" class:is-transparent={transparent}>
    <div>
        <button class="btn btn-sm btn-light" title="Reset window/level" aria-label="Reset window/level">
            <i class="bi bi-brightness-high"></i>
        </button>
        <button class="btn btn-sm btn-light" title="Fit to window" aria-label="Fit to window">
            <i class="bi bi-fullscreen"></i>
        </button>
        <button class="btn btn-sm btn-primary ms-4" title="Save screenshot" aria-label="Save screenshot">
            <i class="bi bi-camera"></i>
        </button>
    </div>
</div>

<style>
    .toolbar {
        position: absolute;
        top: 0;
        left: 0;
        right: 0;
        display: flex;
        justify-content: end;
        align-items: center;
        background-color: rgba(255, 255, 255, 0.8);
    }

    .toolbar.is-transparent {
        background-color: transparent;
    }
</style>