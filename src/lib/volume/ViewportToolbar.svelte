<script lang="ts">
    export let color: string = 'rgba(95, 127, 255, 0.8)';
</script>

<div class="toolbar px-2 py-1" class:has-border={color !== undefined} style={`border-left-color: ${color}`}>
</div>

<style>
    .toolbar {
        position: absolute;
        top: 0;
        left: 0;
        right: 0;
        display: flex;
        align-items: center;
        background-color: rgba(255, 255, 255, 0.8);
    }

    .toolbar.has-border {
        border-left: 1rem solid #000;
    }
</style>