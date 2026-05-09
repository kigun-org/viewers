<script lang="ts">
    import OpenSeadragon, {type FullyLoadedChangeTiledImageEvent} from 'openseadragon';
    import addScaleBar from './openseadragon-scalebar.js';
    import {onMount} from "svelte";
    import Toolbar from "../common/Toolbar.svelte";
    import {createOSDAnnotator} from "@annotorious/openseadragon";

    import '@annotorious/openseadragon/annotorious-openseadragon.css';

    let {
        url,
        mpp,
        annotations = [],
        annotationCallback,
        onscreenshot = undefined
    }: {
        url: string,
        mpp: number,
        annotations?: any[],
        annotationCallback?: (annotation) => Promise<void>,
        onscreenshot?: ((image: Blob) => void)
    } = $props()

    let viewer: OpenSeadragon.Viewer
    let viewerElement: HTMLDivElement

    let toolbarComponent: Toolbar

    let loading = $state(true)

    let showMenu = $state(false)

    function saveScreenshot() {
        if (onscreenshot) {
            // viewer.scalebarInstance.getImageWithScalebarAsCanvas().toBlob((blob: Blob) => { /* ... */ })
            viewer.drawer.canvas.toBlob((blob: Blob) => {
                onscreenshot(blob)
            })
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
            gestureSettingsMouse: { clickToZoom: false },
            // gestureSettingsPen: { clickToZoom: false },
        })
        viewer.scalebar({
            pixelsPerMeter: 1e6 / mpp
        })
        viewer.addHandler('open', () => {
            viewer.world.getItemAt(0).addHandler('fully-loaded-change', (ev: FullyLoadedChangeTiledImageEvent) => {
                loading = !ev.fullyLoaded;
            })
        })

        const anno = createOSDAnnotator(viewer, {
            drawingEnabled: true,
            style: {
                stroke: '#00d7c0',
                strokeWidth: 3,
                // fillOpacity: 0.25
            }
        });

        anno.setAnnotations(annotations); // replace=false

        console.log(anno.getAnnotations());

        // anno.setDrawingTool('polygon' / 'rectangle');
        anno.setDrawingTool('polygon');

        anno.on('clickAnnotation', (annotation, originalEvent) => {
            console.log('Annotation clicked: ' + annotation.id);
        });

        anno.on('createAnnotation', (annotation) => {
            console.log('Annotation created: ' + annotation.id);
            anno.setDrawingEnabled(false)
        });

        // anno.setDrawingEnabled(true);

        // anno.setUser(user);

        // anno.setUserSelectAction(UserSelectAction.EDIT|SELECT|NONE);

        // anno.setVisible(visible);

        // anno.addAnnotation(annotation);
        // anno.clearAnnotations();
        // const removedAnnotation = anno.removeAnnotation(annotationOrId);
        // const previous = anno.updateAnnotation(annotation);  // must have same ID

        // Fits the OpenSeadragon viewer to the bounds of the given annotation.
        // anno.fitBounds(arg, opts?);

        // anno.on('createAnnotation', (annotation) => {
        //     console.log('Annotation created:', annotation);
        // });
        //
        // anno.on('updateAnnotation', (annotation, previous) => {
        //     console.log('Annotation updated:', annotation);
        // });
        //
        // anno.on('deleteAnnotation', (annotation) => {
        //     console.log('Annotation deleted:', annotation);
        // });
    })
</script>

<div bind:this={viewerElement} style="min-height: 200px; aspect-ratio: 4 / 3; background-color: #1a1a1a"></div>

<Toolbar bind:this={toolbarComponent} {loading}
         onfittowindow={() => {}}
         onscreenshot={onscreenshot ? saveScreenshot : undefined}
         onzoomin={() => {}}
         onzoomout={() => {}}>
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
</Toolbar>

{#if (annotations.length > 0 || annotationCallback) && showMenu}
    <div class="k-absolute k-w-64 k-top-12 k-right-2 k-p-2 k-flex k-flex-col k-gap-1 k-bg-base-100/50">
        {#each annotations as annotation, index}
            <div class="k-flex k-items-center k-justify-between k-gap-2">
                <div class="k-text-base-content k-truncate k-flex-grow">
                    {#if annotation.bodies[0]?.value.length > 0}
                        {annotation.bodies[0]?.value}
                    {:else}
                        <span class="k-text-base-content/60">&lt;no name&gt;</span>
                    {/if}
                </div>
            </div>
        {/each}
    </div>
{/if}

<style>
    :global(.openseadragon-container .navigator) {
        margin: 2.75rem 0.35rem 0 0 !important;
    }
</style>