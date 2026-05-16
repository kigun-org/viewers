<script lang="ts">
    import type {Annotation} from '$lib/base/types.ts';
    import {onMount} from "svelte";
    import type {ModelViewerElement} from "@google/model-viewer";

    let {
        modelURL,
        posterURL,
        baseURL = '',

        annotations = [],
        showPins = true,
        showLabels = true,
        editing = false,

        onLoaded,
        onAnnotationAdded,
    }: {
        modelURL: string,
        posterURL?: string,
        baseURL?: string,

        annotations?: Annotation[],
        showPins?: boolean,
        showLabels?: boolean,
        editing?: boolean,

        onLoaded?: () => void,
        onAnnotationAdded?: (a: Annotation) => Promise<void>,
    } = $props()

    let internalViewer: ModelViewerElement;

    async function addAnnotation(annotation: Annotation) {
        await onAnnotationAdded?.(annotation)
    }

    export async function resetCamera() {
        internalViewer.cameraOrbit = "0deg 75deg 105%"
        internalViewer.cameraTarget = "auto auto auto"
        internalViewer.fieldOfView = "auto"
    }

    export function screenshot() {
        return internalViewer.toBlob()
    }

    // Need to update the slots manually, using an #each loop breaks the model-viewer when deleting hotspots
    $effect(() => {
        const hotspotNodeList = internalViewer.querySelectorAll('button');
        if (hotspotNodeList && hotspotNodeList.length > 0) {
            for (const button of hotspotNodeList) {
                internalViewer.removeChild(button);
            }
        }

        if (showPins && annotations && annotations.length > 0) {
            for (const a of annotations) {
                const button = document.createElement('button');
                button.className = 'k-hotspot'
                button.slot = `hotspot-${a.id.substring(0, 8)}`
                button.dataset.visibilityAttribute = 'visible'
                button.dataset.normal = a.target.selector.normal
                button.dataset.position = a.target.selector.position

                if (showLabels && a.body?.value && !editing) {
                    const label = document.createElement('div');
                    label.className = 'k-annotation'
                    label.innerText = a.body.value
                    button.appendChild(label)
                }

                internalViewer.appendChild(button)
            }
        }
    })

    onMount(() => {
        const modelViewer: ModelViewerElement = customElements.get('model-viewer');
        modelViewer!.dracoDecoderLocation = `${baseURL}/draco@1.5.6/`
        modelViewer!.ktx2TranscoderLocation = `${baseURL}/basis-universal@2021-04-15-ba1c3e4/`
        modelViewer!.meshoptDecoderLocation = `${baseURL}/meshoptimizer@0.25.0/meshopt_decoder.js`
        modelViewer!.lottieLoaderLocation = `${baseURL}/lottie-loader/js/LottieLoader.js`

        internalViewer.addEventListener('click', (e) => {
            const model = internalViewer.positionAndNormalFromPoint(e.clientX, e.clientY)
            if (editing && model !== null) {
                const label = prompt("Please enter annotation name")

                if (label !== null) {
                    const annotationID = crypto.randomUUID()

                    addAnnotation({
                        id: annotationID,
                        body: {
                            id: crypto.randomUUID(),
                            annotation: annotationID,
                            purpose: 'identifying',
                            value: label
                        },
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