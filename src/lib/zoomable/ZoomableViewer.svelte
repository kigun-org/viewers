<script lang="ts">
    import type {Annotation} from '$lib/base/types.ts';
    import {onMount} from "svelte";

    let {
        annotations = [],

        onLoaded,

        onAnnotationAdded,
        onAnnotationUpdated,
        onAnnotationRemoved,
    }: {
        annotations?: Annotation[],

        onLoaded?: () => void,

        onAnnotationAdded?: (a: Annotation) => void,
        onAnnotationUpdated?: (a: Annotation) => void,
        onAnnotationRemoved?: (a: Annotation) => void,
    } = $props()

    export function zoomIn() {
        console.log("Zooming in...")
    }

    export function zoomOut() {
        console.log("Zooming out...")
    }

    export function fitToWindow() {
        console.log("Fiting to window...")
    }

    export function addAnnotation(annotation: Annotation) {
        if (onAnnotationAdded) {
            onAnnotationAdded(annotation)
        }
    }

    export function updateAnnotation(annotation: Annotation) {
        if (onAnnotationUpdated) {
            onAnnotationUpdated(annotation)
        }
    }

    export function removeAnnotation(annotation: Annotation) {
        if (onAnnotationRemoved) {
            onAnnotationRemoved(annotation)
        }
    }

    onMount(() => {
        if (onLoaded) {
            setTimeout(onLoaded, 1_000);
        }
    })
</script>

<div class="testarea k-h-full k-bg-blue-300"></div>

<style>
    .testarea {
        background-color: #e5e5f7;
        opacity: 0.8;
        background-image:  linear-gradient(30deg, #444cf7 12%, transparent 12.5%, transparent 87%, #444cf7 87.5%, #444cf7), linear-gradient(150deg, #444cf7 12%, transparent 12.5%, transparent 87%, #444cf7 87.5%, #444cf7), linear-gradient(30deg, #444cf7 12%, transparent 12.5%, transparent 87%, #444cf7 87.5%, #444cf7), linear-gradient(150deg, #444cf7 12%, transparent 12.5%, transparent 87%, #444cf7 87.5%, #444cf7), linear-gradient(60deg, #444cf777 25%, transparent 25.5%, transparent 75%, #444cf777 75%, #444cf777), linear-gradient(60deg, #444cf777 25%, transparent 25.5%, transparent 75%, #444cf777 75%, #444cf777);
        background-size: 20px 35px;
        background-position: 0 0, 0 0, 10px 18px, 10px 18px, 0 0, 10px 18px;
    }
</style>