<script lang="ts">
    import Container from "$lib/base/Container.svelte";
    import type {Annotation, ToolbarAction} from "$lib/base/types.ts";
    import AnnotationMenuItem from "$lib/base/AnnotationMenuItem.svelte";
    import ZoomableViewer from "$lib/zoomable/ZoomableViewer.svelte";
    import {settled, tick} from "svelte";
    import type {Resource} from "$lib/types.ts";

    let {
        resource,
        screenshotCallback,
        initialAnnotations = [],
        annotationURL,
        annotationUser,
        annotationMode
    }: {
        resource: Resource,
        screenshotCallback?: (image: Blob) => Promise<boolean>,
        initialAnnotations?: Annotation[],
        annotationURL?: string,
        annotationUser?: number,
        annotationMode?: 'edit' | 'interact',
        baseURL?: string,
    } = $props();

    // svelte-ignore state_referenced_locally
    let annotations: Annotation[] = $state(initialAnnotations);

    // svelte-ignore state_referenced_locally
    let showAnnotations: boolean = $state(initialAnnotations.length > 0 || !!annotationURL);

    let viewer: ZoomableViewer | undefined = $state();

    let loading: boolean = $state(true);

    let editing: boolean = $state(false);

    let drawing = $state(false);
    let drawingPolygon = $state(false);
    let annotationName: string | null = $state("");

    let selectedAnnotation = $state();

    const actions: ToolbarAction[][] = $derived([
        [
            {
                name: showAnnotations ? "Hide annotations" : "Show annotations",
                active: showAnnotations,
                hidden: annotations.length === 0,
                onclick: toggleAnnotations,
                icon: showAnnotations ?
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

    async function viewerLoaded() {
        if (annotationURL) {
            const response = await fetch(annotationURL)
            annotations = await response.json()
        }

        loading = false;
    }

    async function screenshot() {
        if (screenshotCallback) {
            const imageBlob = await viewer?.screenshot()

            if (imageBlob) {
                await screenshotCallback(imageBlob)
            }
        }
    }

    function toggleAnnotations() {
        if (showAnnotations) {
            drawing = false
            editing = false
        }
        showAnnotations = !showAnnotations
    }

    function toggleEditing() {
        if (editing) {
            drawing = false
        }
        editing = !editing
    }

    function toggleDrawPolygon() {
        if (!drawing) {
            annotationName = prompt("Please enter annotation name", "")
            drawing = (annotationName !== null)
        } else if (drawingPolygon) {
            drawing = false
        }
        drawingPolygon = true
    }

    function toggleDrawRectangle() {
        if (!drawing) {
            annotationName = prompt("Please enter annotation name", "")
            drawing = (annotationName !== null)
        } else if (!drawingPolygon) {
            drawing = false
        }
        drawingPolygon = false
    }


    function selectionChanged(selected: Annotation[]) {
        selectedAnnotation = (selected.length > 0) ? selected[0] : undefined
    }

    async function annotationAdded(annotation: Annotation) {
        loading = true
        drawing = false

        await tick()

        if (annotationName) {
            annotation.body = {value: annotationName}
        }

        const response = await fetch(annotationURL!, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "X-CSRFToken": (<HTMLMetaElement>document.head.querySelector('meta[name="csrf-token"]'))?.content
            },
            body: JSON.stringify(annotation),
        })

        if (response.ok) {
            annotations.push(await response.json())
        }

        await settled()

        loading = false
    }

    async function editAnnotation(annotation: Annotation) {
        const label = prompt("Please enter annotation name", annotation.body?.value);

        if (label !== null) {
            const copy = Object.assign({}, annotation)
            if (copy.body) {
                copy.body = Object.assign({}, annotation.body)
                copy.body.value = label.trim()
            } else {
                copy.body = {value: label.trim()};
            }

            await annotationUpdated(copy)
        }
    }

    async function annotationUpdated(annotation: Annotation) {
        loading = true
        const previousEditingState = editing
        editing = false

        await tick()

        const response = await fetch(`${annotationURL!}${annotation.id}/`, {
            method: "PUT",
            headers: {
                "Content-Type": "application/json",
                "X-CSRFToken": (<HTMLMetaElement>document.head.querySelector('meta[name="csrf-token"]'))?.content
            },
            body: JSON.stringify(annotation),
        })

        if (response.ok) {
            const updatedAnnotation = await response.json()
            const index = annotations.findIndex(a => a.id === updatedAnnotation.id)
            if (index > -1) {
                annotations[index] = updatedAnnotation
            }
        }

        await settled()

        loading = false
        editing = previousEditingState
    }


    async function deleteAnnotation(annotation: Annotation) {
        if (confirm("Are you sure you want to delete the annotation?")) {
            await annotationDeleted(annotation)
        }
    }

    function deleteSelectedAnnotation() {
        deleteAnnotation(selectedAnnotation)
    }

    async function annotationDeleted(annotation: Annotation) {
        const index = annotations.findIndex((x) => x.id === annotation.id)
        if (index > -1) {
            loading = true

            await tick()

            const response = await fetch(`${annotationURL!}${annotation.id}/`, {
                method: "DELETE",
                headers: {
                    "Content-Type": "application/json",
                    "X-CSRFToken": (<HTMLMetaElement>document.head.querySelector('meta[name="csrf-token"]'))?.content
                },
            })

            if (response.ok) {
                annotations.splice(index, 1)
            }

            await settled()

            loading = false
        }
    }
</script>

<div class="viewers" style="aspect-ratio: 4 / 3">
    <div class="k-relative k-bg-base-200 k-h-full">
        <Container {actions} {loading} onScreenshot={screenshotCallback ? screenshot : undefined}
                   showMenuButton={(annotations.length > 0 || !!annotationURL) && showAnnotations}
                   menuVisible={annotations.length > 0}>
            <ZoomableViewer bind:this={viewer}
                            {editing} {drawing} {drawingPolygon}
                            url={resource.url}
                            mpp={resource.params?.mpp}
                            {annotations}
                            onAnnotationAdded={annotationAdded}
                            onAnnotationUpdated={annotationUpdated}
                            onAnnotationDeleted={annotationDeleted}
                            onLoaded={viewerLoaded}
                            onSelectionChanged={selectionChanged}
                            {showAnnotations}
            />

            {#snippet menu()}
                <ul class="k-flex k-flex-col k-gap-1">
                    {#each annotations as annotation (annotation.id)}
                        <li>
                            <AnnotationMenuItem {annotation} {loading}
                                                selected={selectedAnnotation?.id === annotation.id}
                                                user={annotationUser} mode={annotationMode}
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

                {#if annotationURL && annotationMode}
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
                                class:k-btn-neutral={!(drawing && drawingPolygon)}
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
                                class:k-btn-neutral={!(drawing && !drawingPolygon)}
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
            {/snippet}
        </Container>
    </div>
</div>
