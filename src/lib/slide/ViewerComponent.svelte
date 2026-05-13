<script lang="ts">
    import OpenSeadragon, {type FullyLoadedChangeTiledImageEvent} from 'openseadragon';
    import addScaleBar from './openseadragon-scalebar.js';
    import {onMount, tick} from "svelte";
    import Toolbar from "../common/Toolbar.svelte";
    import {createOSDAnnotator, UserSelectAction} from "@annotorious/openseadragon";

    import '@annotorious/openseadragon/annotorious-openseadragon.css';

    let {
        url,
        mpp,
        annotations = [],
        annotationCallback,
        screenshotCallback
    }: {
        url: string,
        mpp: number,
        annotations?: {}[],
        screenshotCallback?: ((image: Blob) => void)
        annotationCallback?: ((annotations: {}[]) => Promise<void>),
    } = $props()

    let viewer: OpenSeadragon.Viewer
    let viewerElement: HTMLDivElement

    let toolbarComponent: Toolbar

    let annotationsList = $state(annotations);

    let showAnnotations = $state(annotationsList.length > 0 || !!annotationCallback);

    let showMenu = $state(!!annotationCallback);

    let editing = $state(false);

    let userSelectAction: UserSelectAction = UserSelectAction.NONE;
    let selectedAnnotation = $state(undefined);

    let drawing = $state(false);
    let drawingPolygon = $state(false);
    let annotationName: string | null = $state("");

    let loading = $state(true);

    let anno;

    function saveScreenshot() {
        if (screenshotCallback) {
            // viewer.scalebarInstance.getImageWithScalebarAsCanvas().toBlob((blob: Blob) => { /* ... */ })
            viewer.drawer.canvas.toBlob((blob: Blob) => {
                screenshotCallback(blob)
            })
        }
    }

    function toggleAnnotations() {
        if (showAnnotations) {
            drawing = false
            anno.setDrawingEnabled(drawing)
            viewer.gestureSettingsByDeviceType('mouse').dblClickToZoom = !drawing

            editing = false
            userSelectAction = UserSelectAction.NONE
            anno.setUserSelectAction(userSelectAction)
        }
        showAnnotations = !showAnnotations
        anno.setVisible(showAnnotations)
    }

    function toggleEditing() {
        if (editing) {
            anno.cancelSelected()

            tick().then(() => {
                editing = false
                userSelectAction = UserSelectAction.NONE
                anno.setUserSelectAction(userSelectAction)

                drawing = false
                anno.setDrawingEnabled(drawing)
                viewer.gestureSettingsByDeviceType('mouse').dblClickToZoom = !drawing
            })
        } else {
            editing = true
            userSelectAction = UserSelectAction.EDIT
            anno.setUserSelectAction(userSelectAction)
        }
    }

    function toggleDrawPolygon() {
        if (!drawing) {
            annotationName = prompt("Please enter annotation name", "")
            if (annotationName !== null) {
                drawing = true
            }
        } else if (drawingPolygon) {
            drawing = false
        }
        anno.setDrawingEnabled(drawing)
        viewer.gestureSettingsByDeviceType('mouse').dblClickToZoom = !drawing

        drawingPolygon = true
        anno.setDrawingTool('polygon')

    }

    function toggleDrawRectangle() {
        if (!drawing) {
            annotationName = prompt("Please enter annotation name", "")
            if (annotationName !== null) {
                drawing = true
            }
        } else if (!drawingPolygon) {
            drawing = false
        }
        anno.setDrawingEnabled(drawing)
        viewer.gestureSettingsByDeviceType('mouse').dblClickToZoom = !drawing

        drawingPolygon = false
        anno.setDrawingTool('rectangle')

    }

    function editAnnotation(index: number) {
        const label = prompt("Please enter annotation name", annotationsList[index].bodies[0].value);

        if (label !== null) {
            annotationsList[index].bodies[0].value = label
            updateAnnotations(annotationsList)
        }
    }

    // const previous = anno.updateAnnotation(annotation);  // must have same ID

    // function deleteAnnotation(index: number) {
    //     if (confirm("Are you sure you want to delete the annotation?")) {
    //         const [removed] = annotationsList.splice(index, 1)
    //         anno.removeAnnotation(removed)
    //     }
    // }

    function deleteSelectedAnnotation() {
        if (confirm("Are you sure you want to delete the annotation?")) {
            anno.removeAnnotation(selectedAnnotation)
        }
    }


    onMount(() => {
        addScaleBar(OpenSeadragon)

        viewer = OpenSeadragon({
            element: viewerElement,
            tileSources: url,
            visibilityRatio: 0.7,
            minZoomImageRatio: 1,
            maxZoomPixelRatio: 1,
            showNavigator: true,
            navigatorPosition: "BOTTOM_RIGHT",
            navigatorBorderColor: 'transparent',
            navigatorDisplayRegionColor: '#00d7c0',
            zoomInButton: toolbarComponent.getZoomInButton(),
            zoomOutButton: toolbarComponent.getZoomOutButton(),
            homeButton: toolbarComponent.getFitToWindowButton(),
            showFullPageControl: false,
            gestureSettingsMouse: {clickToZoom: false, dblClickToZoom: true}
        })
        viewer.scalebar({
            pixelsPerMeter: 1e6 / mpp
        })
        viewer.addHandler('open', () => {
            viewer.world.getItemAt(0).addHandler('fully-loaded-change', (ev: FullyLoadedChangeTiledImageEvent) => {
                loading = !ev.fullyLoaded;
            })
        })

        userSelectAction = UserSelectAction.NONE
        anno = createOSDAnnotator(viewer, {
            drawingEnabled: false,
            userSelectAction: userSelectAction,
            style: {
                stroke: '#00d7c0',
                strokeWidth: 3,
                // fillOpacity: 0.25
            }
        });

        anno.setAnnotations(annotationsList); // replace=false

        anno.on('selectionChanged', (annotations) => {
            selectedAnnotation = (annotations.length > 0) ? annotations[0] : undefined;
        });

        anno.on('createAnnotation', (annotation) => {
            annotation.bodies = [{value: annotationName}]
            annotationsList.push(annotation)

            drawing = false
            anno.setDrawingEnabled(drawing)
            viewer.gestureSettingsByDeviceType('mouse').dblClickToZoom = !drawing

            if (annotationCallback) {
                userSelectAction = UserSelectAction.NONE
                anno.setUserSelectAction(userSelectAction)
                loading = true;

                annotationCallback(annotationsList).then((updatedAnnotations) => {
                    userSelectAction = UserSelectAction.EDIT
                    anno.setUserSelectAction(userSelectAction)
                    loading = false;
                })
            }
        });

        anno.on('updateAnnotation', (annotation, previous) => {
            const index = annotationsList.indexOf(previous)
            if (index > -1) {
                annotationsList[index] = annotation;
            }

            if (annotationCallback) {
                const previousUserSelectAction = userSelectAction
                userSelectAction = UserSelectAction.NONE
                anno.setUserSelectAction(userSelectAction)
                loading = true;

                annotationCallback(annotationsList).then((updatedAnnotations) => {
                    if (previousUserSelectAction === UserSelectAction.NONE) {
                        userSelectAction = UserSelectAction.NONE
                    } else {
                        userSelectAction = UserSelectAction.EDIT
                    }
                    anno.setUserSelectAction(userSelectAction)
                    loading = false;
                })
            }
        });

        anno.on('deleteAnnotation', (annotation) => {
            const index = annotationsList.findIndex(a => a.id === annotation.id);
            if (index > -1) {
                annotationsList.splice(index, 1);
            }

            if (annotationCallback) {
                userSelectAction = UserSelectAction.NONE
                anno.setUserSelectAction(userSelectAction)
                loading = true;

                annotationCallback(annotationsList).then((updatedAnnotations) => {
                    userSelectAction = UserSelectAction.EDIT
                    anno.setUserSelectAction(userSelectAction)
                    loading = false;
                })
            }
        });

        // anno.on('clickAnnotation', (annotation, originalEvent) => {
        //     console.log('Annotation clicked: ' + annotation.id);
        // });

        // anno.setUser(user);

        // anno.setVisible(visible);

        // Fits the OpenSeadragon viewer to the bounds of the given annotation.
        // anno.fitBounds(arg, opts?);
    })
</script>

<div bind:this={viewerElement} style="min-height: 200px; aspect-ratio: 4 / 3; background-color: #1a1a1a"></div>

<Toolbar bind:this={toolbarComponent} {loading}
         onfittowindow={() => {}}
         onscreenshot={screenshotCallback ? saveScreenshot : undefined}
         onzoomin={() => {}}
         onzoomout={() => {}}>
    {#if showAnnotations && annotationCallback}
        <button class="k-btn k-btn-sm k-btn-square k-me-3"
                class:k-btn-active={showMenu}
                onclick={() => showMenu = !showMenu}
                title="Show menu" aria-label="Show menu"
                disabled={loading}>
            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24">
                <path fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"
                      stroke-width="2" d="M9 6h11M9 12h11M9 18h11M5 6v.01M5 12v.01M5 18v.01"/>
            </svg>
        </button>
    {/if}
    {#if annotationsList.length > 0}
        <button aria-label={showAnnotations? "Hide annotations" : "Show annotations"}
                title={showAnnotations? "Hide annotations" : "Show annotations"}
                class="k-btn k-btn-sm k-btn-square k-me-3"
                disabled={loading} onclick={toggleAnnotations}>
            {#if showAnnotations}
                <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24">
                    <g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"
                       stroke-width="2">
                        <path d="M9.442 9.432a3 3 0 0 0 4.113 4.134M15 11a3 3 0 0 0-3-3"/>
                        <path d="M17.152 17.162L13.414 20.9a2 2 0 0 1-2.827 0l-4.244-4.243a8 8 0 0 1-.476-10.794m2.18-1.82a8.003 8.003 0 0 1 10.91 10.912M3 3l18 18"/>
                    </g>
                </svg>
            {:else}
                <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24">
                    <g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"
                       stroke-width="2">
                        <path d="M9 11a3 3 0 1 0 6 0a3 3 0 0 0-6 0"/>
                        <path d="M17.657 16.657L13.414 20.9a2 2 0 0 1-2.827 0l-4.244-4.243a8 8 0 1 1 11.314 0"/>
                    </g>
                </svg>
            {/if}
        </button>
    {/if}
</Toolbar>

{#if (annotationsList.length > 0 || annotationCallback) && showMenu && showAnnotations}
    <div class="k-absolute k-w-64 k-top-12 k-right-2 k-p-2 k-flex k-flex-col k-gap-1 k-bg-base-100/85">
        {#each annotationsList as annotation, index}
            <div class="k-flex k-items-center k-justify-between k-gap-2 k-h-8">
                <div class="k-text-base-content k-truncate k-flex-grow">
                    {#if annotation.bodies[0]?.value.length > 0}
                        {annotation.bodies[0]?.value}
                    {:else}
                        <span class="k-text-base-content/60">&lt;no name&gt;</span>
                    {/if}
                </div>
                <!--{#if annotationCallback && editing}-->
                <!--    <button class="k-btn k-btn-sm k-btn-square k-btn-outline"-->
                <!--            title="Edit annotation" aria-label="Edit annotation"-->
                <!--            onclick={() => editAnnotation(index)}-->
                <!--            disabled={loading}>-->
                <!--        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24">-->
                <!--            <path fill="none" stroke="currentColor" stroke-linecap="round"-->
                <!--                  stroke-linejoin="round" stroke-width="2"-->
                <!--                  d="M4 20h4L18.5 9.5a2.828 2.828 0 1 0-4-4L4 16zm9.5-13.5l4 4"/>-->
                <!--        </svg>-->
                <!--    </button>-->
                <!--    <button class="k-btn k-btn-sm k-btn-square k-btn-outline k-btn-error"-->
                <!--            title="Delete annotation" aria-label="Delete annotation"-->
                <!--            onclick={() => deleteAnnotation(index)}-->
                <!--            disabled={loading}>-->
                <!--        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24">-->
                <!--            <path fill="none" stroke="currentColor" stroke-linecap="round"-->
                <!--                  stroke-linejoin="round" stroke-width="2"-->
                <!--                  d="M4 7h16m-10 4v6m4-6v6M5 7l1 12a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2l1-12M9 7V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v3"/>-->
                <!--        </svg>-->
                <!--    </button>-->
                <!--{/if}-->
            </div>
            <!--{#if annotationsList.length > 0}-->
            <!--            <div class="k-py-1">-->
            <!--                {annotationsList.length} annotation{(annotationsList.length !== 1) ? 's' : ''}-->
            <!--            </div>-->
        {:else}
            <div class="k-flex k-items-center k-justify-center k-gap-2 k-h-8">
                <div class="k-text-center k-text-base-content/60">
                    No annotations
                </div>
            </div>
        {/each}

        {#if annotationCallback}
            <button class="k-btn k-btn-sm k-btn-square k-w-full k-my-2"
                    class:k-btn-neutral={!editing}
                    class:k-btn-accent={editing}
                    onclick={toggleEditing}
                    disabled={loading}>
                <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24">
                    <g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"
                       stroke-width="2">
                        <path stroke-linecap="round" stroke-linejoin="round"
                              d="m16.862 4.487 1.687-1.688a1.875 1.875 0 1 1 2.652 2.652L6.832 19.82a4.5 4.5 0 0 1-1.897 1.13l-2.685.8.8-2.685a4.5 4.5 0 0 1 1.13-1.897L16.863 4.487Zm0 0L19.5 7.125"/>
                    </g>
                </svg>
                {#if editing}
                    Done editing
                {:else}
                    Edit
                {/if}
            </button>

            {#if editing}
                <button class="k-btn k-btn-sm k-btn-square k-w-full k-mt-2"
                        class:k-btn-neutral={!drawing || !drawingPolygon}
                        class:k-btn-accent={drawing && drawingPolygon}
                        onclick={toggleDrawPolygon}
                        disabled={loading}>
                    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24">
                        <g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"
                           stroke-width="2">
                            <path d="M9 11a3 3 0 1 0 6 0a3 3 0 0 0-6 0"/>
                            <path d="M12.794 21.322a2 2 0 0 1-2.207-.422l-4.244-4.243a8 8 0 1 1 13.59-4.616M16 19h6m-3-3v6"/>
                        </g>
                    </svg>
                    Add polygon
                </button>
                <button class="k-btn k-btn-sm k-btn-square k-w-full k-mt-2"
                        class:k-btn-neutral={!drawing || drawingPolygon}
                        class:k-btn-accent={drawing && !drawingPolygon}
                        onclick={toggleDrawRectangle}
                        disabled={loading}>
                    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24">
                        <g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"
                           stroke-width="2">
                            <path d="M9 11a3 3 0 1 0 6 0a3 3 0 0 0-6 0"/>
                            <path d="M12.794 21.322a2 2 0 0 1-2.207-.422l-4.244-4.243a8 8 0 1 1 13.59-4.616M16 19h6m-3-3v6"/>
                        </g>
                    </svg>
                    Add rectangle
                </button>
                <button class="k-btn k-btn-sm k-btn-square k-btn-error k-w-full k-mt-2"
                        onclick={deleteSelectedAnnotation}
                        disabled={loading || !selectedAnnotation}>
                    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24">
                        <path fill="none" stroke="currentColor" stroke-linecap="round"
                              stroke-linejoin="round" stroke-width="2"
                              d="M4 7h16m-10 4v6m4-6v6M5 7l1 12a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2l1-12M9 7V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v3"/>
                    </svg>
                    Delete selected
                </button>
            {/if}
        {/if}
    </div>
{/if}

<style>
    :global(.openseadragon-container) {
        background-color: oklch(96.1151% 0 0/1) !important;
    }

    :global(.openseadragon-container .navigator) {
        margin: 2.75rem 0.35rem 0 0 !important;
    }
</style>