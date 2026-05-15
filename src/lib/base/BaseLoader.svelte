<script lang="ts">
    import ModelViewer2 from "$lib/ModelViewer2.svelte";
    import {fade} from "svelte/transition";

    let {
        clickToLoad = true
    }: {
        clickToLoad?: boolean
    } = $props();

    let loadingStarted = $state(false);

    async function delayed(message: string) {
        // return new Promise((resolve, reject) => setTimeout(() => {
        //     const test = Math.random();
        //     if (test < 0.5) {
        //         resolve(message);
        //     } else {
        //         reject('error time')
        //     }
        // }, 1_500));
        return new Promise<void>((resolve, reject) => setTimeout(() => {
            resolve();
            // reject("Server error");
        }, 1_500));
        // return new Promise(resolve => {resolve(true)})
    }
</script>

<div class="viewers" style="aspect-ratio: 4 / 3; width: 48rem; height: 36rem;">
    <div class="k-relative k-bg-base-200 k-h-full">
        {#if clickToLoad && !loadingStarted}
            <div class="k-h-full k-flex k-flex-col k-items-center k-justify-center k-gap-4">
                <button class="k-btn k-btn-lg k-btn-outline" onclick={() => loadingStarted = true}>
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" class="k-size-7">
                        <path stroke-linecap="round" stroke-linejoin="round" d="M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5M16.5 12 12 16.5m0 0L7.5 12m4.5 4.5V3" />
                    </svg>
                    Click to load
                </button>
            </div>
        {:else}
            <svelte:boundary>
                <ViewerExample></ViewerExample>
                {await delayed()}

                {#snippet pending()}
                    <div in:fade class="k-h-full k-flex k-flex-col k-items-center k-justify-center k-gap-6">
                        <div class="k-loading k-loading-spinner k-loading-xl"></div>
                        <span>Loading...</span>
                    </div>
                {/snippet}

                {#snippet failed(error, reset)}
                    <div class="k-h-full k-flex k-flex-col k-items-center k-justify-center k-gap-4 k-bg-error/10">
                        Error: {error}
                        <button class="k-btn k-btn-error" onclick={reset}>
                            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5"
                                 stroke="currentColor" class="k-size-5">
                                <path stroke-linecap="round" stroke-linejoin="round"
                                      d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0 3.181 3.183a8.25 8.25 0 0 0 13.803-3.7M4.031 9.865a8.25 8.25 0 0 1 13.803-3.7l3.181 3.182m0-4.991v4.99"/>
                            </svg>
                            Reload
                        </button>
                    </div>
                {/snippet}
            </svelte:boundary>
        {/if}
    </div>
</div>