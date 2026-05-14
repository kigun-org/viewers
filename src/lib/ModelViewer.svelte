<script lang="ts">
    import "./tailwind.css";

    import ModelViewerComponent from "$lib/model/ModelViewerComponent.svelte";
    import type {ModelProps} from "$lib/types.ts";

    let {
        resource,
        annotations = [],
        baseURL = '',
        screenshotCallback,
        annotationCallback
    }: ModelProps = $props();
</script>

<div class="viewers" style="aspect-ratio: 4 / 3">
    <div class="k-relative k-h-full k-bg-base-200">
        <ModelViewerComponent modelURL={resource.url}
                              posterURL={resource.poster}
                              {baseURL}
                              {annotations}
                              {annotationCallback}
                              {screenshotCallback}/>
    </div>
</div>