<script lang="ts">
    import type { Component, Snippet } from 'svelte';
    import ViewerPanelButton from './ViewerPanelButton.svelte';

    let { label, icon: Icon, panelLabel = label, disabled = false, children }: { label: string; icon: Component<{size?: number; "aria-hidden"?: boolean | "true"}>; panelLabel?: string; disabled?: boolean; children?: Snippet } = $props();
    const id = $props.id();
    let open = $state(false);
    let container: HTMLDivElement;

    function closeOutside(event: Event) {
        if (!event.composedPath().includes(container)) open = false;
    }

    function escape(event: KeyboardEvent) {
        if (event.key === 'Escape') {
            event.preventDefault();
            event.stopPropagation();
            open = false;
            container.querySelector<HTMLButtonElement>('button[aria-controls]')?.focus();
        }
    }

    $effect(() => {
        if (!open) return;
        const listeners = new AbortController();
        const { signal } = listeners;
        container.addEventListener('keydown', escape, { signal });
        container.ownerDocument.addEventListener('pointerdown', closeOutside, { capture: true, signal });
        container.ownerDocument.addEventListener('focusin', closeOutside, { capture: true, signal });
        return () => listeners.abort();
    });
</script>

<div bind:this={container}>
    <ViewerPanelButton {label} icon={Icon} panelId={id} {disabled} bind:open/>
    <div class="panel-stack" hidden={!open}>
        <fieldset id={id} class="options-panel fieldset rounded-box border border-base-300 bg-base-100 p-4 shadow-md"
                  aria-label={panelLabel}>
            {@render children?.()}
        </fieldset>
    </div>
</div>
