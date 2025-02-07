<script lang="ts">
    import "./tailwind.css";

    import ViewerComponent from "./slide/ViewerComponent.svelte";

    let { url, mpp, onscreenshot } : {
        url: string,
        mpp: number,
        onscreenshot?: (image: Blob) => void
    } = $props()
</script>

<div class="viewers" style="aspect-ratio: 4 / 3">
    <div class="k-relative k-h-full k-bg-base-200">
        <ViewerComponent {url} {mpp} {onscreenshot} />
    </div>
</div>