<script lang="ts">
    let { errorMessage }: {errorMessage: string} = $props();
</script>

<i class="bi bi-exclamation-triangle fs-1 text-danger"></i>
<div class="text-danger-emphasis">Error: {errorMessage}</div>
