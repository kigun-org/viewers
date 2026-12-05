<script lang="ts">
    let { ondismiss }: { ondismiss: () => void } = $props();
</script>

<div class="alert alert-warning viewer-warning" role="alert">
    <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none"
         stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">
        <path d="M12 3 2 21h20ZM12 9v5m0 3h.01"/>
    </svg>
    <span>No scan loaded.</span>
    <span class="tooltip tooltip-top tooltip-end" data-tip="Dismiss warning">
        <button type="button" class="btn btn-xs btn-square" aria-label="Dismiss warning" onclick={ondismiss}>
            <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                 stroke-width="2" stroke-linecap="round"><path d="m6 6 12 12M18 6 6 18"/></svg>
        </button>
    </span>
</div>
