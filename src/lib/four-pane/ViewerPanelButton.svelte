<script lang="ts">
    import type { Component } from 'svelte';
    import ViewerTooltip from './ViewerTooltip.svelte';

    let { label, icon: Icon, panelId, disabled = false, open = $bindable() }: {
        label: string;
        icon: Component<{size?: number; 'aria-hidden'?: boolean | 'true'}>;
        panelId: string;
        disabled?: boolean;
        open?: boolean;
    } = $props();
</script>

<ViewerTooltip {label}>
    <button type="button" class="btn btn-sm btn-square" class:btn-active={open}
            aria-label={label} aria-controls={disabled ? undefined : panelId} aria-expanded={!!open} {disabled} onclick={() => open = !open}>
        <Icon aria-hidden="true" />
    </button>
</ViewerTooltip>
