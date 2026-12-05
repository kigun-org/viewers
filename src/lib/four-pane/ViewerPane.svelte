<script lang="ts">
    import Maximize2 from '@lucide/svelte/icons/maximize-2';
    import ViewerTooltip from './ViewerTooltip.svelte';
    import type { Snippet } from 'svelte';

    let { name, showLabels, children, local, expanded, hidden, stacked, onmaximize }: {
        name: string;
        showLabels: boolean;
        children: Snippet;
        local?: Snippet;
        expanded: boolean;
        hidden: boolean;
        stacked: boolean;
        onmaximize: () => void;
    } = $props();
</script>

<section aria-label={name} class="pane bg-base-100" class:expanded {hidden}>
    <header hidden={expanded || (stacked && name !== '3D')} class="pane-header border-b border-base-300">
        <h2 class="pane-name pane-label" hidden={!showLabels}><span class="view-name-text">{name}</span></h2>
        {#if !stacked}
            <ViewerTooltip label="Maximize">
                <button type="button" class="btn btn-sm btn-square pane-toggle"
                        aria-label="Maximize" aria-pressed={expanded}
                        onclick={onmaximize}>
                    <Maximize2 aria-hidden="true" />
                </button>
            </ViewerTooltip>
        {/if}
    </header>
    {#if local}<div class="pane-local">{@render local()}</div>{/if}
    <div class="viewport">{@render children()}</div>
</section>
