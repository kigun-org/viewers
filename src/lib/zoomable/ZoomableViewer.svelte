<script lang="ts">
    import type {Annotation} from '$lib/base/types.ts';
    import {onMount} from "svelte";

    import OpenSeadragon, {type FullyLoadedChangeTiledImageEvent} from 'openseadragon';
    import {attachMetricScalebar} from './metricScalebar';

    import {
        createOSDAnnotator,
        UserSelectAction,
        type ImageAnnotation,
        type OpenSeadragonAnnotator
    } from "@annotorious/openseadragon";
    import '@annotorious/openseadragon/annotorious-openseadragon.css';
    import {AnnotationAdapter} from "$lib/zoomable/adapter.js";

    let {
        url,
        mpp,

        annotations = [],
        showAnnotations = true,
        editing = false,
        drawing = $bindable(false),
        drawingPolygon = $bindable(false),

        onLoaded,
        onSelectionChanged,
        onAnnotationAdded,
        onAnnotationUpdated,
        onAnnotationDeleted
    }: {
        url: string,
        mpp?: number,

        annotations?: Annotation[],
        showAnnotations?: boolean,
        editing?: boolean,
        drawing?: boolean,
        drawingPolygon?: boolean,

        onLoaded?: () => void,
        onSelectionChanged?: (selected: Annotation[]) => void,
        onAnnotationAdded?: (a: Annotation) => Promise<void>,
        onAnnotationUpdated?: (a: Annotation) => Promise<void>,
        onAnnotationDeleted?: (a: Annotation) => Promise<void>,
    } = $props()

    let imageAnnotations: ImageAnnotation[] = $derived.by(() => {
        return annotations.map(a => {
            return {
                ...a,
                target: { id: a.target, selector: a.selector }
            }
        })
    })

    let internalViewer: OpenSeadragon.Viewer
    let viewerElement: HTMLDivElement

    let anno: OpenSeadragonAnnotator = $state.raw()

    let userSelectAction: UserSelectAction = $state(UserSelectAction.NONE)

    export function zoomIn() {
        internalViewer?.singleZoomInAction()
    }

    export function zoomOut() {
        internalViewer?.singleZoomOutAction()
    }

    export function fitToWindow() {
        internalViewer?.viewport.goHome()
    }

    export function screenshot() {
        return new Promise<Blob>((resolve) => {
            internalViewer!.drawer.canvas.toBlob((blob: Blob | null) => {
                if (blob) {
                    resolve(blob)
                }
            })
        })
    }

    $effect(() => {
        anno?.setAnnotations(imageAnnotations)
    })

    $effect(() => {
        anno?.setVisible(showAnnotations)
    })

    $effect(() => {
        if (!editing) {
            userSelectAction = UserSelectAction.NONE
            drawing = false
            anno?.cancelSelected()
        } else {
            userSelectAction = UserSelectAction.EDIT
        }
    })

    $effect(() => {
        anno?.setUserSelectAction(userSelectAction)
    })

    $effect(() => {
        anno?.setDrawingTool(drawingPolygon ? 'polygon' : 'rectangle')
        anno?.setDrawingEnabled(drawing)

        if (internalViewer) {
            internalViewer.gestureSettingsByDeviceType('mouse').dblClickToZoom = !drawing
        }
    })

    onMount(() => {
        internalViewer = OpenSeadragon({
            element: viewerElement,
            tileSources: url,
            visibilityRatio: 0.7,
            minZoomImageRatio: 1,
            maxZoomPixelRatio: 1,
            showNavigationControl: false,
            showNavigator: true,
            navigatorPosition: "BOTTOM_RIGHT",
            navigatorBorderColor: 'transparent',
            navigatorDisplayRegionColor: '#00d7c0',
            gestureSettingsMouse: {clickToZoom: false, dblClickToZoom: true}
        })

        const detachScalebar = mpp !== undefined && Number.isFinite(mpp) && mpp > 0
            ? attachMetricScalebar(internalViewer, mpp)
            : undefined

        internalViewer.addHandler('open', () => {
            internalViewer.world.getItemAt(0).addHandler('fully-loaded-change',
                (ev: FullyLoadedChangeTiledImageEvent) => {
                    if (ev.fullyLoaded) {
                        onLoaded?.()
                    }
                }
            )
        })

        anno = createOSDAnnotator(internalViewer, {
            drawingEnabled: false,
            userSelectAction: userSelectAction,
            adapter: new AnnotationAdapter(),
            style: {
                stroke: "#00d7c0",
                strokeWidth: 3,
                // fillOpacity: 0.25
            }
        });

        if (onSelectionChanged) {
            anno.on('selectionChanged', onSelectionChanged)
        }

        anno.on('createAnnotation', async (annotation: ImageAnnotation) => {
            await onAnnotationAdded?.(annotation)
        });

        anno.on('updateAnnotation', async (annotation: ImageAnnotation, previous: ImageAnnotation) => {
            await onAnnotationUpdated?.(annotation)
        });

        anno.on('deleteAnnotation', async (annotation: ImageAnnotation) => {
            await onAnnotationDeleted?.(annotation)
        });

        return () => {
            detachScalebar?.()
            anno.destroy()
            internalViewer.destroy()
        }
    })
</script>

<div bind:this={viewerElement} style="min-height: 200px; aspect-ratio: 4 / 3; background-color: #1a1a1a"></div>

<style>
    :global(.openseadragon-container) {
        background-color: oklch(96.1151% 0 0/1) !important;
    }

    :global(.openseadragon-container .navigator) {
        margin: 2.75rem 0.35rem 0 0 !important;
    }

    :global(.openseadragon-container .metric-scalebar) {
        position: absolute;
        pointer-events: none;
        text-align: center;
        color: black;
        background: rgba(255, 255, 255, 0.7);
        border-bottom: 2px solid black;
    }
</style>
