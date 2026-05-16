<script lang="ts">
    import type {Annotation} from '$lib/base/types.ts';
    import {onMount} from "svelte";
    import type {ModelViewerElement} from "@google/model-viewer";

    let {
        annotations = [],
        showPins = true,
        showLabels = true,

        onLoaded,

        onAnnotationAdded,
        onAnnotationUpdated,
        onAnnotationRemoved,
    }: {
        annotations?: Annotation[],
        showPins?: boolean,
        showLabels?: boolean,

        onLoaded?: () => void,

        onAnnotationAdded?: (a: Annotation) => void,
        onAnnotationUpdated?: (a: Annotation) => void,
        onAnnotationRemoved?: (a: Annotation) => void,
    } = $props()


    const baseURL = '/extra';

    let modelURL = "/examples/ar_models/Astronaut.glb"

    let posterURL; // = "/examples/ar_models/poster-astronaut.webp";

    let editing = false;


    let internalViewer;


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
        onAnnotationAdded?.(annotation)
    }

    export function updateAnnotation(annotation: Annotation) {
        onAnnotationUpdated?.(annotation)
    }

    export function removeAnnotation(annotation: Annotation) {
        onAnnotationRemoved?.(annotation)
    }

    onMount(() => {
        const modelViewer: ModelViewerElement = customElements.get('model-viewer');
        modelViewer!.dracoDecoderLocation = `${baseURL}/draco@1.5.6/`
        modelViewer!.ktx2TranscoderLocation = `${baseURL}/basis-universal@2021-04-15-ba1c3e4/`
        modelViewer!.meshoptDecoderLocation = `${baseURL}/meshoptimizer@0.25.0/meshopt_decoder.js`
        modelViewer!.lottieLoaderLocation = `${baseURL}/lottie-loader/js/LottieLoader.js`

        internalViewer.addEventListener('click', (e) => {
            const model = internalViewer.positionAndNormalFromPoint(e.clientX, e.clientY)
            if (editing && model !== null) {
                const label = prompt("Please enter annotation name", "")

                if (label !== null) {
                    const annotationID = crypto.randomUUID()

                    addAnnotation({
                        id: annotationID,
                        bodies: [
                            {
                                id: crypto.randomUUID(),
                                annotation: annotationID,
                                purpose: 'identifying',
                                value: label
                            }
                        ],
                        target: {
                            annotation: annotationID,
                            selector: {
                                normal: model.normal.toString(),
                                position: model.position.toString(),
                            }
                        }
                    })
                }
                editing = false;
            }
        })

        internalViewer.addEventListener('load', () => {
            onLoaded?.()
        })
    })
</script>

<model-viewer ar ar-modes="webxr scene-viewer quick-look"
              bind:this={internalViewer}
              camera-controls disable-tap
              shadow-intensity="1"
              src={modelURL}
              poster={posterURL}
              tone-mapping="neutral">
    <div slot="progress-bar"></div>
</model-viewer>

<style>
    model-viewer {
        height: 100%;
        width: 100%;

        :global(.k-hotspot) {
            display: block;
            width: 16px;
            height: 16px;
            border-radius: 8px;
            border: none;
            background-color: oklch(var(--a));
            box-sizing: border-box;
            pointer-events: none;

            :global(.k-annotation) {
                background-color: oklch(var(--b1) / 0.9);
                color: oklch(var(--bc));
                position: absolute;
                transform: translate(10px, 10px);
                border-radius: 10px;
                padding: 10px;
                transition: 0.2s;
            }

            &:not([data-visible]) {
                opacity: 0.4;

                :global(.k-annotation) {
                    opacity: 0;
                }
            }
        }
    }

    /* This keeps child nodes hidden while the element loads */
    :not(:defined) > * {
        display: none;
    }
</style>