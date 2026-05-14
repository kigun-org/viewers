<script lang="ts">
    import "./tailwind.css";

    import SlideViewerComponent from "./slide/SlideViewerComponent.svelte";
    import {onMount} from "svelte";

    let {
        resource,
        onscreenshot,
        annotationCallback
    }: {
        resource: SlideResource,
        onscreenshot?: (image: Blob) => void,
        annotationCallback: ((annotations: {}[]) => Promise<void>),
    } = $props()

    let wrapper: HTMLElement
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
            <SlideViewerComponent url={resource.url}
                                  mpp={resource.params?.mpp}
                                  annotations={resource.params?.annotations}
                                  annotationCallback={annotationCallback}
                                  screenshotCallback={onscreenshot} />
        {/if}
    </div>
</div>