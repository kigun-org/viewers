<script lang="ts">
    import type { Snippet } from 'svelte';

    let { label, children }: { label: string; children: Snippet } = $props();
    let anchor: HTMLSpanElement;
    let dismissed = $state(false);
    let offset = $state(0);

    function reveal() {
        const bounds = anchor.getBoundingClientRect();
        const viewer = anchor.closest('.viewer')!.getBoundingClientRect();
        offset = Math.max(0, 144 - (bounds.right - viewer.left));
        dismissed = false;
    }

    function onEscape(event: KeyboardEvent) {
        if (event.key === 'Escape' && anchor.matches(':hover, :has(:focus-visible)')) dismissed = true;
    }
</script>

<svelte:window onkeydown={onEscape} />

<!-- svelte-ignore a11y_no_static_element_interactions (The wrapper only manages the tooltip. Its child button handles activation.) -->
<span class="viewer-tooltip" bind:this={anchor} onpointerenter={reveal} onfocusin={reveal}
      onpointerdown={() => dismissed = true} class:dismissed style:--tip-offset={offset + 'px'}>
    {@render children()}
    <span class="viewer-tooltip-label" aria-hidden="true">{label}</span>
</span>
