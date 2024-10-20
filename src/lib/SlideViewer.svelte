<script lang="ts">
    import Toolbar from "$lib/toolbar/Toolbar.svelte";
</script>

<div class="viewer-container">
    <Toolbar/>
    <h1>Slide viewer</h1>
</div>

<style>
    .viewer-container {
        position: relative;
        aspect-ratio: 4 / 3;
        background-color: aliceblue;
    }
</style>