<script lang="ts">
    import type {Annotation} from '$lib/base/types.ts';
    import {onMount} from "svelte";

    import OpenSeadragon, {type FullyLoadedChangeTiledImageEvent} from 'openseadragon';
    import addScaleBar from './openseadragon-scalebar.js';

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
    let selectedAnnotation = $state(undefined)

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
        if (mpp) {
            addScaleBar(OpenSeadragon)
        }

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

        if (mpp) {
            internalViewer.scalebar({pixelsPerMeter: 1e6 / mpp})
        }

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

        anno.on('selectionChanged', (selected: ImageAnnotation[]) => {
            selectedAnnotation = (selected.length > 0) ? selected[0] : undefined;
        });

        anno.on('createAnnotation', async (annotation: ImageAnnotation) => {
            await onAnnotationAdded?.(annotation)
            // anno.cancelSelected()
        });

        anno.on('updateAnnotation', async (annotation: ImageAnnotation, previous: ImageAnnotation) => {
            await onAnnotationUpdated?.(annotation)
            // const previousUserSelectAction = userSelectAction
            // userSelectAction = UserSelectAction.NONE
            // // anno.setUserSelectAction(userSelectAction)
            //
            // annotationCallback(annotationsList).then((_updatedAnnotations) => {
            //     if (previousUserSelectAction === UserSelectAction.NONE) {
            //         userSelectAction = UserSelectAction.NONE
            //     } else {
            //         userSelectAction = UserSelectAction.EDIT
            //     }
            // //     anno.setUserSelectAction(userSelectAction)
            // })
        });

        anno.on('deleteAnnotation', async (annotation: ImageAnnotation) => {
            await onAnnotationDeleted?.(annotation)
        //     if (annotationCallback) {
        //         userSelectAction = UserSelectAction.NONE
        //
        //         annotationCallback(annotationsList).then((_updatedAnnotations) => {
        //             userSelectAction = UserSelectAction.EDIT
        //         })
        //     }
        });


        // anno.on('clickAnnotation', (annotation, originalEvent) => {
        //     console.log('Annotation clicked: ' + annotation.id);
        // });

        // anno.setUser(user);

        // Fits the OpenSeadragon viewer to the bounds of the given annotation.
        // anno.fitBounds(arg, opts?);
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
</style>