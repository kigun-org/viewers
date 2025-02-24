<script lang="ts">
    import "./tailwind.css";

    import ViewerComponent from "./slide/ViewerComponent.svelte";
    import {onMount} from "svelte";

    let { url, mpp, onscreenshot } : {
        url: string,
        mpp: number,
        onscreenshot?: (image: Blob) => void
    } = $props()

    let wrapper: HTMLElement = $state()
    let viewerVisible: boolean = $state(false)

    onMount(() => {
        // Show component once it is in view
        new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    viewerVisible = true
                }
            })
        }).observe(wrapper)
    })
</script>

<div class="viewers" style="aspect-ratio: 4 / 3">
    <div bind:this={wrapper} class="k-relative k-h-full k-bg-base-200">
        {#if viewerVisible}
            <ViewerComponent {url} {mpp} {onscreenshot} />
        {/if}
    </div>
</div>