<script lang="ts">
    import Toolbar from "$lib/base/Toolbar.svelte";
    import type {ToolbarAction} from "$lib/base/types.ts";
    import {type Snippet} from "svelte";
    import {blur} from "svelte/transition";

    let {
        menu,
        children,

        loading = false,
        screenshotCallback,
        actions,

        showMenuButton = menu !== undefined,
        menuVisible = (menu !== undefined) && showMenuButton,
    }: {
        menu?: Snippet,
        children: Snippet,

        loading?: boolean,
        screenshotCallback?: (image: Blob) => Promise<boolean>,
        actions?: ToolbarAction[][],

        showMenuButton?: boolean,
        menuVisible?: boolean,
    } = $props();

    let errorMessage: string | undefined = $state()
</script>

<div class="k-h-full k-card k-relative k-bg-lime-200/30">
    {@render children()}

    <Toolbar loading={loading} error={!!errorMessage}
             showMenuButton={showMenuButton} bind:menuVisible={menuVisible}
             screenshotCallback={screenshotCallback}
             {actions} />

    {#if showMenuButton && menuVisible && menu}
        <div transition:blur={{duration: 150}} class="k-absolute k-top-14 k-right-4 k-bg-base-100/85 k-p-3 k-rounded-lg">
            {@render menu()}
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
</div>
