<script lang="ts">
    import {type ToolbarAction} from "$lib/base/types.ts";
    import {blur} from 'svelte/transition';
    import {onMount, settled, tick} from "svelte";

    let {
        transparent = false,
        loading = false,
        error = false,
        showMenuButton = false,
        menuVisible = $bindable(false),
        screenshotCallback,
        actions = []
    }: {
        transparent?: boolean,
        loading?: boolean,
        error?: boolean,
        showMenuButton?: boolean,
        menuVisible?: boolean,
        screenshotCallback?: (image: Blob) => Promise<boolean>
        actions?: ToolbarAction[][]
    } = $props()

    let screenshotPending = $state(false)

    async function onscreenshot() {
        if (screenshotCallback) {
            screenshotPending = true

            await tick()

            const result = await screenshotCallback(new Blob())
            console.log(result)

            await settled()

            screenshotPending = false
        }
    }
</script>

<div class={{
        "k-absolute k-top-0 k-w-full k-min-h-10 k-px-1.5 k-py-1 k-flex k-gap-5 k-justify-end": true,
        "k-bg-base-100/90": !transparent
    }}>
    {#if loading}
        <div out:blur class="k-loading k-loading-spinner k-text-base-content/50 k-me-2"></div>
    {/if}

    {#if showMenuButton}
        <button title="Show menu" aria-label="Show menu"
                class="k-btn k-btn-sm k-btn-square"
                class:k-btn-active={menuVisible}
                disabled={loading || error}
                onclick={() => menuVisible = !menuVisible}>
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5"
                 stroke="currentColor" class="k-size-6">
                <path stroke-linecap="round" stroke-linejoin="round"
                      d="M8.25 6.75h12M8.25 12h12m-12 5.25h12M3.75 6.75h.007v.008H3.75V6.75Zm.375 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0ZM3.75 12h.007v.008H3.75V12Zm.375 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Zm-.375 5.25h.007v.008H3.75v-.008Zm.375 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Z"/>
            </svg>
        </button>
    {/if}

    {#each actions as actionGroup}
        <div class="k-flex k-gap-2">
            {#each actionGroup as action}
                <button title={action.name} aria-label={action.name}
                        class="k-btn k-btn-sm k-btn-square"
                        class:k-btn-primary={action.primary}
                        class:k-btn-active={action.active}
                        class:k-hidden={action.hidden}
                        disabled={action.disabled || loading || error}
                        onclick={action.onclick}>
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5"
                         stroke="currentColor" class="k-size-7">
                        {@html action.icon}
                    </svg>
                </button>
            {/each}
        </div>
    {/each}

    {#if screenshotCallback}
        <button title="Take screenshot" aria-label="Take screenshot"
                class="k-btn k-btn-sm k-btn-square k-btn-primary"
                disabled={screenshotPending || loading || error}
                onclick={onscreenshot}>
            {#if screenshotPending}
                <span in:blur class="k-loading k-loading-spinner k-loading-sm"></span>
            {:else}
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5"
                     stroke="currentColor" class="k-size-7">
                    <path stroke-linecap="round" stroke-linejoin="round"
                          d="M6.827 6.175A2.31 2.31 0 0 1 5.186 7.23c-.38.054-.757.112-1.134.175C2.999 7.58 2.25 8.507 2.25 9.574V18a2.25 2.25 0 0 0 2.25 2.25h15A2.25 2.25 0 0 0 21.75 18V9.574c0-1.067-.75-1.994-1.802-2.169a47.865 47.865 0 0 0-1.134-.175 2.31 2.31 0 0 1-1.64-1.055l-.822-1.316a2.192 2.192 0 0 0-1.736-1.039 48.774 48.774 0 0 0-5.232 0 2.192 2.192 0 0 0-1.736 1.039l-.821 1.316Z"/>
                    <path stroke-linecap="round" stroke-linejoin="round"
                          d="M16.5 12.75a4.5 4.5 0 1 1-9 0 4.5 4.5 0 0 1 9 0ZM18.75 10.5h.008v.008h-.008V10.5Z"/>
                </svg>
            {/if}
        </button>
    {/if}
</div>