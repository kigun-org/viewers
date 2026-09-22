<script lang="ts">
    import Toolbar from "$lib/base/Toolbar.svelte";
    import type {ToolbarAction} from "$lib/base/types.ts";
    import {onMount, type Snippet} from "svelte";
    import {blur} from "svelte/transition";

    let {
        menu,
        children,

        loading = false,
        errorMessage,
        onScreenshot,
        actions,

        showMenuButton = menu !== undefined,
        menuVisible = (menu !== undefined) && showMenuButton,
    }: {
        menu?: Snippet,
        children: Snippet,

        loading?: boolean,
        errorMessage?: string,
        onScreenshot?: () => Promise<void>,
        actions?: ToolbarAction[][],

        showMenuButton?: boolean,
        menuVisible?: boolean,
    } = $props();

    let wrapper: HTMLElement
    let viewerVisible: boolean = $state(false)

    onMount(() => {
        // Show component once it is in view, then stop observing
        const observer = new IntersectionObserver((entries) => {
            if (entries.some(entry => entry.isIntersecting)) {
                viewerVisible = true
                observer.disconnect()
            }
        })
        observer.observe(wrapper)
        return () => observer.disconnect()
    })
</script>

<div bind:this={wrapper} class="k-h-full k-card k-relative">
    {#if viewerVisible}
        {@render children()}

        <Toolbar loading={loading} error={!!errorMessage}
                 showMenuButton={showMenuButton} bind:menuVisible={menuVisible}
                 onScreenshot={onScreenshot}
                 {actions} />

        {#if showMenuButton && menuVisible}
            <div transition:blur={{duration: 150}} class="k-absolute k-top-14 k-right-4 k-w-72 k-bg-base-100/85 k-p-2 k-rounded-lg">
                {@render menu?.()}
            </div>
        {/if}

        {#if errorMessage}
            <div role="alert" class="k-absolute k-bottom-4 k-left-4 k-alert k-alert-error k-w-auto">
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" class="k-size-6">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126ZM12 15.75h.007v.008H12v-.008Z" />
                </svg>
                <span>{errorMessage}</span>
            </div>
        {/if}
    {/if}
</div>
