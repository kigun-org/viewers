<script lang="ts">
    import { tick, untrack, type Snippet } from 'svelte';
    import { MediaQuery } from 'svelte/reactivity';
    import ChevronDown from '@lucide/svelte/icons/chevron-down';
    import Minimize2 from '@lucide/svelte/icons/minimize-2';
    import ViewerPane from '../four-pane/ViewerPane.svelte';
    import ViewerTooltip from '../four-pane/ViewerTooltip.svelte';

    let { panes, pane, local: paneLocal, toolbar, initialMaximized, showLabels = true,
        onlayout, surface = $bindable(), externalRenderer = false }: {
        panes: readonly string[];
        pane: Snippet<[string]>;
        local?: Snippet<[string]>;
        toolbar?: Snippet;
        initialMaximized?: string;
        showLabels?: boolean;
        onlayout?: (visible: string[]) => void;
        surface?: HTMLDivElement;
        externalRenderer?: boolean;
    } = $props();
    const tabletOrSmaller = new MediaQuery('(max-width: 1024px)');
    let maximized = $state<string | null>(untrack(() => initialMaximized ?? null));
    let selectedSlice = $state(untrack(() => panes[1]));
    let single = $derived(panes.length === 1);
    let stacked = $derived(!single && tabletOrSmaller.current);
    let expandedPane = $derived(stacked || single ? null : maximized);
    let visible = $derived(stacked ? [panes[0], selectedSlice] : expandedPane ? [expandedPane] : [...panes]);

    $effect(() => {
        const current = visible;
        const notify = onlayout;
        untrack(() => notify?.(current));
    });
    $effect(() => {
        if (!stacked || !surface) return;
        const root = surface.getRootNode();
        if (!(root instanceof ShadowRoot)) return;
        root.host.setAttribute('data-stacked', '');
        return () => root.host.removeAttribute('data-stacked');
    });

    let menu = $state<HTMLDetailsElement>();
    let trigger = $state<HTMLElement>();

    function chooseView(pane: string) {
        maximized = pane;
        closeMenu();
    }

    function closeMenu() {
        if (menu) menu.open = false;
        trigger?.focus();
    }

    function closeOutside(event: Event) {
        if (menu?.open && !event.composedPath().includes(menu)) menu.open = false;
    }

    function escapeMenu(event: KeyboardEvent) {
        if (menu?.open && event.key === 'Escape') {
            event.preventDefault();
            closeMenu();
        }
    }

    async function restore() {
        const previous = maximized;
        maximized = null;
        await tick();
        surface?.querySelector<HTMLButtonElement>(`section[aria-label="${CSS.escape(previous ?? '')}"] .pane-toggle`)?.focus();
    }

    async function maximize(pane: string) {
        maximized = pane;
        await tick();
        trigger?.focus();
    }
</script>

<svelte:document onpointerdown={closeOutside} onfocusin={closeOutside} onkeydown={escapeMenu} />

<div class="surface" class:external-renderer={externalRenderer} bind:this={surface}>
    {@render toolbar?.()}
    {#if expandedPane}
        <header class="switcher pane-header border-b border-base-300">
            <details class="dropdown pane-name" bind:this={menu}>
                <summary class="btn btn-sm view-trigger" bind:this={trigger} aria-label={`View: ${expandedPane}`}>
                    <span class="view-name-text">{expandedPane}</span>
                    <ChevronDown size={14} aria-hidden="true" />
                </summary>
                <ul class="dropdown-content menu rounded-box border border-base-300 bg-base-100 shadow-md">
                    {#each panes as pane}
                        <li><button type="button" aria-current={pane === expandedPane ? 'true' : undefined}
                                    onclick={() => chooseView(pane)}>{pane}</button></li>
                    {/each}
                </ul>
            </details>
            <ViewerTooltip label="Restore">
                <button type="button" class="btn btn-sm btn-square" aria-label="Restore" onclick={restore}>
                    <Minimize2 aria-hidden="true" />
                </button>
            </ViewerTooltip>
        </header>
    {/if}
    <div class="panes bg-base-300" class:single class:stacked>
        {#if single}
            {@render pane(panes[0])}
        {:else}
            {#each panes as name (name)}
                <ViewerPane {name} {showLabels} {stacked} expanded={expandedPane === name}
                    hidden={!visible.includes(name)}
                    onmaximize={() => maximize(name)}>
                    {#snippet local()}{@render paneLocal?.(name)}{/snippet}
                    {#snippet children()}{@render pane(name)}{/snippet}
                </ViewerPane>
            {/each}
            {#if stacked}
                <header class="slice-switcher pane-header border-b border-base-300">
                    <div class="pane-name relative">
                        <select class="btn btn-sm view-trigger view-name-text" aria-label="Slice view" bind:value={selectedSlice}>
                            {#each panes.slice(1) as slice}
                                <option value={slice}>{slice}</option>
                            {/each}
                        </select>
                        <ChevronDown size={14} aria-hidden="true"
                            class="pointer-events-none absolute end-1.5 top-1/2 -translate-y-1/2" />
                    </div>
                </header>
            {/if}
        {/if}
    </div>
</div>
