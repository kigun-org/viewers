<script lang="ts">
    import "./tailwind.css";

    import ModelViewerComponent from "$lib/model/ModelViewerComponent.svelte";

    let {
        modelURL,
        posterURL,
        annotations = [],
        baseURL = '',
        screenshotCallback,
        annotationCallback
    }: {
        modelURL: string,
        posterURL?: string,
        annotations?: {}[],
        baseURL: string,
        screenshotCallback?: ((blob: Blob) => void),
        annotationCallback?: ((annotations: {}[]) => Promise<void>)
    } = $props();
</script>

<div class="viewers" style="aspect-ratio: 4 / 3">
    <div class="k-relative k-h-full k-bg-base-200">
        <ModelViewerComponent {modelURL} {posterURL} {annotations} {baseURL} {screenshotCallback} {annotationCallback} />
    </div>
</div>