<script lang="ts">
    import Container from "$lib/base/Container.svelte";
    import type {Annotation, ToolbarAction} from "$lib/base/types.ts";
    import AnnotationMenuItem from "$lib/base/AnnotationMenuItem.svelte";
    import ZoomableViewer from "$lib/zoomable/ZoomableViewer.svelte";

    let {
        screenshotCallback
    }: {
        screenshotCallback?: (image: Blob) => Promise<boolean>
    } = $props();

    let annotationsList: Annotation[] = $state([
        {id: crypto.randomUUID(), body: {value: "First"}},
        {id: crypto.randomUUID(), body: {}},
        {id: crypto.randomUUID(), body: {value: "Second but really long long long title..."}}
    ]);

    let annotationCallback = $state(() => {
    });

    let showLabels: boolean = $state(true)
    let showPins: boolean = $state(annotationsList.length > 0 || !!annotationCallback);

    let viewer: ZoomableViewer | undefined = $state();

    let loading: boolean = $state(true);

    const actions: ToolbarAction[][] = $derived([
        [
            {
                name: showLabels ? "Hide labels" : "Show labels",
                active: showLabels,
                hidden: !showPins || annotationsList.length === 0,
                onclick: () => showLabels = !showLabels,
                icon: showLabels ?
                    `<path fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"
                  d="M16.52 7H6a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h10.52a1 1 0 0 0 .78-.375L21 12l-3.7-4.625A1 1 0 0 0 16.52 7"/>`
                    :
                    `<path fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"
                  d="M7 7H6a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h10.52a1 1 0 0 0 .394-.081m1.86-2.137L21 12l-3.7-4.625A1 1 0 0 0 16.52 7H11M3 3l18 18"/>`
            },
            {
                name: showPins ? "Hide pins" : "Show pins",
                active: showPins,
                hidden: annotationsList.length === 0,
                onclick: () => showPins = !showPins,
                icon: showPins ?
                    `<g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">
                        <path d="M9 11a3 3 0 1 0 6 0a3 3 0 0 0-6 0"/>
                        <path d="M17.657 16.657L13.414 20.9a2 2 0 0 1-2.827 0l-4.244-4.243a8 8 0 1 1 11.314 0"/>
                    </g>`
                    :
                    `<g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">
                        <path d="M9.442 9.432a3 3 0 0 0 4.113 4.134M15 11a3 3 0 0 0-3-3"/>
                        <path d="M17.152 17.162L13.414 20.9a2 2 0 0 1-2.827 0l-4.244-4.243a8 8 0 0 1-.476-10.794m2.18-1.82a8.003 8.003 0 0 1 10.91 10.912M3 3l18 18"/>
                    </g>`
            }
        ],
        [
            {
                name: "Zoom in",
                onclick: () => viewer?.zoomIn(),
                icon: `<path stroke-linecap="round" stroke-linejoin="round" d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607ZM10.5 7.5v6m3-3h-6" />`
            },
            {
                name: "Zoom out",
                onclick: () => viewer?.zoomOut(),
                icon: `<path stroke-linecap="round" stroke-linejoin="round" d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607ZM13.5 10.5h-6" />`
            },
            {
                name: "Fit to window",
                onclick: () => viewer?.fitToWindow(),
                icon: `<path stroke-linecap="round" stroke-linejoin="round" d="M7.5 3.75H6A2.25 2.25 0 0 0 3.75 6v1.5M16.5 3.75H18A2.25 2.25 0 0 1 20.25 6v1.5m0 9V18A2.25 2.25 0 0 1 18 20.25h-1.5m-9 0H6A2.25 2.25 0 0 1 3.75 18v-1.5M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" />`
            }
        ],
    ])

    function viewerLoaded() {
        loading = false;
    }

    function editAnnotation(annotation: Annotation) {
        viewer?.updateAnnotation(annotation)
    }

    function deleteAnnotation(annotation: Annotation) {
        viewer?.removeAnnotation(annotation)
    }

    function annotationAdded(annotation: Annotation) {
        console.log("adding annotation");
        loading = true;
        setTimeout(() => {
            console.log("done adding")
            loading = false;
        }, 1_000)
    }

    function annotationUpdated(annotation: Annotation) {
        console.log("updating annotation")
        loading = true;
        setTimeout(() => {
            console.log("done updating")
            loading = false;
        }, 1_000)
    }

    function annotationRemoved(annotation: Annotation) {
        console.log("removing annotation")
        loading = true;
        setTimeout(() => {
            console.log("done removing")
            loading = false;
        }, 1_000)
    }
</script>

<div class="viewers" style="aspect-ratio: 4 / 3; width: 48rem; height: 36rem">
    <div class="k-relative k-bg-base-200 k-h-full">
        <Container {actions} {loading} screenshotCallback={screenshotCallback}
                   showMenuButton={(annotationsList.length > 0 || annotationCallback) && showPins}>
            <ZoomableViewer bind:this={viewer}
                            onAnnotationAdded={annotationAdded}
                            onAnnotationUpdated={annotationUpdated}
                            onAnnotationRemoved={annotationRemoved}
                            onLoaded={viewerLoaded}
                            {showLabels}
                            {showPins}
            />

            {#snippet menu()}
                <ul class="k-flex k-flex-col k-gap-1">
                    {#each annotationsList as annotation}
                        <li>
                            <AnnotationMenuItem {annotation} {loading}
                                                onEdit={editAnnotation}
                                                onDelete={deleteAnnotation}/>
                        </li>
                    {:else}
                        <li>
                            <div class="k-italic k-text-center k-text-base-content/70 k-h-10 k-py-2.5">
                                No annotations
                            </div>
                        </li>
                    {/each}
                </ul>
            {/snippet}
        </Container>
    </div>
</div>
