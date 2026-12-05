<script lang="ts">
    import {onMount} from 'svelte';
    import OpenSeadragon from 'openseadragon';
    import {createOSDAnnotator, UserSelectAction, type ImageAnnotation, type OpenSeadragonAnnotator} from '@annotorious/openseadragon';
    import annotationStyles from '@annotorious/openseadragon/annotorious-openseadragon.css?inline';
    import type {Annotation} from '$lib/types';
    import {AnnotationAdapter, isImageSelector} from './adapter';
    import {attachMetricScalebar} from './metricScalebar';

    let {
        url,
        mpp,
        annotations,
        visible,
        editing,
        drawing,
        canUpdate,
        canDelete,
        onload,
        onstreaming,
        onerror,
        onselect,
        oncreate,
        onupdate,
        ondelete,
    }: {
        url: string;
        mpp?: number;
        annotations: readonly Annotation[];
        visible: boolean;
        editing: boolean;
        drawing?: 'polygon' | 'rectangle';
        canUpdate: (annotation: Annotation) => boolean;
        canDelete: (annotation: Annotation) => boolean;
        onload: () => void;
        onstreaming: (pending: boolean) => void;
        onerror: (message: string) => void;
        onselect: (annotation?: Annotation) => void;
        oncreate: (annotation: Annotation) => Promise<void>;
        onupdate: (annotation: Annotation) => Promise<void>;
        ondelete: (annotation: Annotation) => Promise<void>;
    } = $props();

    let viewer = $state.raw<OpenSeadragon.Viewer>();
    let annotator = $state.raw<OpenSeadragonAnnotator<ImageAnnotation, Annotation>>();
    let element: HTMLDivElement;

    export function zoomIn() {
        viewer?.singleZoomInAction();
    }

    export function zoomOut() {
        viewer?.singleZoomOutAction();
    }

    export function fitToWindow() {
        viewer?.viewport.goHome();
    }

    export async function screenshot() {
        const canvas = viewer?.drawer.canvas;
        if (!canvas) throw new Error('The image is not ready to capture.');
        return new Promise<Blob>((resolve, reject) => {
            canvas.toBlob(blob => {
                if (blob) resolve(blob);
                else reject(new Error('Could not capture the image.'));
            });
        });
    }

    function restoreAnnotations() {
        annotator?.setAnnotations($state.snapshot(annotations).filter(annotation => isImageSelector(annotation.selector)));
    }

    $effect(restoreAnnotations);
    $effect(() => annotator?.setVisible(visible));
    $effect(() => {
        if (editing && visible) {
            annotator?.setUserSelectAction(annotation => canUpdate(annotation) ? UserSelectAction.EDIT :
                canDelete(annotation) ? UserSelectAction.SELECT : UserSelectAction.NONE);
        } else {
            annotator?.setUserSelectAction(UserSelectAction.NONE);
            annotator?.cancelSelected();
        }
    });

    $effect(() => {
        if (drawing) annotator?.setDrawingTool(drawing);
        else annotator?.cancelDrawing();
        annotator?.setDrawingEnabled(!!drawing);
        if (viewer) viewer.gestureSettingsByDeviceType('mouse').dblClickToZoom = !drawing;
    });

    onMount(() => {
        const osd = OpenSeadragon({
            element,
            visibilityRatio: 0.7,
            minZoomImageRatio: 1,
            maxZoomPixelRatio: 1,
            showNavigationControl: false,
            showNavigator: true,
            navigatorPosition: 'BOTTOM_RIGHT',
            navigatorBorderColor: 'transparent',
            navigatorDisplayRegionColor: '#00d7c0',
            gestureSettingsMouse: {clickToZoom: false, dblClickToZoom: true},
        });
        viewer = osd;

        const detachScalebar = mpp !== undefined && Number.isFinite(mpp) && mpp > 0
            ? attachMetricScalebar(osd, mpp) : undefined;

        let loaded = false;
        osd.addHandler('fully-loaded-change', event => {
            onstreaming(!event.fullyLoaded);
            if (!loaded && event.fullyLoaded) {
                loaded = true;
                onload();
            }
        });
        osd.addHandler('open-failed', event => onerror(`Could not load the zoomable image. ${event.message}`));
        osd.addHandler('tile-load-failed', event => {
            if (!loaded && event.maxReached && event.tile?.level === event.tiledImage.source.minLevel) {
                onerror(`Could not load the zoomable image tiles. ${event.message}`);
            }
        });

        const anno = createOSDAnnotator(osd, {
            drawingEnabled: false,
            userSelectAction: UserSelectAction.NONE,
            adapter: new AnnotationAdapter(),
            style: {stroke: '#00d7c0', strokeWidth: 3},
        });
        annotator = anno;

        let mounted = true;
        anno.on('selectionChanged', ([selected]) => onselect(selected));

        async function persist(save: (annotation: Annotation) => Promise<void>, annotation: Annotation) {
            await save(annotation);
            // Annotorious changes its own shapes first. Restore the last saved shapes when the write fails.
            if (mounted) restoreAnnotations();
        }

        anno.on('createAnnotation', annotation => { void persist(oncreate, annotation); });
        anno.on('updateAnnotation', annotation => { void persist(onupdate, annotation); });
        anno.on('deleteAnnotation', annotation => { void persist(ondelete, annotation); });
        osd.open({tileSource: url});

        return () => {
            mounted = false;
            detachScalebar?.();
            anno.destroy();
            osd.destroy();
        };
    });
</script>

<svelte:element this={'style'}>{annotationStyles}</svelte:element>
<div class="image" bind:this={element}></div>

<style>
    .image {
        width: 100%;
        height: 100%;
        background: #1a1a1a;
    }

    .image :global(.openseadragon-container) {
        background-color: oklch(96.1151% 0 0 / 1) !important;
    }

    .image :global(.navigator) {
        margin: 2.75rem 0.35rem 0 0 !important;
    }

    .image :global(.metric-scalebar) {
        position: absolute;
        pointer-events: none;
        text-align: center;
        color: black;
        background: rgb(255 255 255 / 0.7);
        border-bottom: 2px solid black;
    }
</style>
