<script lang="ts">
    import Container from "$lib/base/Container.svelte";
    import type {Annotation, ToolbarAction} from "$lib/base/types.ts";
    import AnnotationMenuItem from "$lib/base/AnnotationMenuItem.svelte";
    import ModelViewer from "$lib/model/ModelViewer.svelte";
    import {settled, tick} from "svelte";
    import type {Resource} from "$lib/types.ts";

    let {
        resource,
        screenshotCallback,
        initialAnnotations = [],
        annotationURL,
        annotationUser,
        annotationMode,
        baseURL,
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
    let showLabels: boolean = $state(true)

    let viewer: ModelViewer | undefined = $state();

    let loading: boolean = $state(true);
    let errorMessage: string | undefined = $state();

    let editing: boolean = $state(false);

    const actions: ToolbarAction[][] = $derived([
        [
            {
                name: showLabels ? "Hide labels" : "Show labels",
                active: showLabels,
                hidden: !showAnnotations || annotations.length === 0,
                onclick: () => showLabels = !showLabels,
                icon: showLabels ?
                    `<path fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                  d="M16.52 7H6a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h10.52a1 1 0 0 0 .78-.375L21 12l-3.7-4.625A1 1 0 0 0 16.52 7"/>`
                    :
                    `<path fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                  d="M7 7H6a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h10.52a1 1 0 0 0 .394-.081m1.86-2.137L21 12l-3.7-4.625A1 1 0 0 0 16.52 7H11M3 3l18 18"/>`
            },
            {
                name: showAnnotations ? "Hide pins" : "Show pins",
                active: showAnnotations,
                hidden: annotations.length === 0,
                onclick: () => showAnnotations = !showAnnotations,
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
                name: "Reset camera",
                onclick: () => viewer?.resetCamera(),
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

    function viewerFailed(message: string) {
        errorMessage = message
        loading = false
    }

    async function screenshot() {
        if (screenshotCallback) {
            const imageBlob = await viewer?.screenshot()

            if (imageBlob) {
                await screenshotCallback(imageBlob)
            }
        }
    }

    async function annotationAdded(annotation: Annotation) {
        loading = true;

        await tick()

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
        editing = false
    }

    async function editAnnotation(annotation: Annotation) {
        const label = prompt("Please enter annotation name", annotation.body?.value);

        if (label !== null) {
            loading = true;

            await tick()

            const copy = Object.assign({}, annotation)
            if (copy.body) {
                copy.body = Object.assign({}, annotation.body)
                copy.body.value = label.trim()
            } else {
                copy.body = {value: label.trim()};
            }

            const response = await fetch(`${annotationURL!}${annotation.id}/`, {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json",
                    "X-CSRFToken": (<HTMLMetaElement>document.head.querySelector('meta[name="csrf-token"]'))?.content
                },
                body: JSON.stringify(copy),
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
        }
    }

    async function deleteAnnotation(annotation: Annotation) {
        if (confirm("Are you sure you want to delete the annotation?")) {
            const index = annotations.findIndex((x) => x.id === annotation.id)
            if (index > -1) {
                loading = true;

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
    }
</script>

<div class="viewers" style="aspect-ratio: 4 / 3">
    <div class="k-relative k-bg-base-200 k-h-full">
        <Container {actions} {loading} {errorMessage} onScreenshot={screenshotCallback ? screenshot : undefined}
                   showMenuButton={(annotations.length > 0 || !!annotationURL) && showAnnotations}
                   menuVisible={annotations.length > 0}>
            <ModelViewer bind:this={viewer}
                         bind:editing={editing}
                         modelURL={resource.url}
                         posterURL={resource.poster}
                         {baseURL}
                         {annotations}
                         onAnnotationAdded={annotationAdded}
                         onLoaded={viewerLoaded}
                         onError={viewerFailed}
                         {showAnnotations} {showLabels}/>

            {#snippet menu()}
                <ul class="k-flex k-flex-col k-gap-1">
                    {#each annotations as annotation}
                        <li>
                            <AnnotationMenuItem {annotation} {loading}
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
                    <button class="k-btn k-btn-sm k-btn-square k-w-full k-mt-2"
                            class:k-btn-neutral={!editing}
                            class:k-btn-accent={editing}
                            onclick={() => editing = !editing}
                            disabled={loading}>
                        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24">
                            <g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"
                               stroke-width="2">
                                <path d="M9 11a3 3 0 1 0 6 0a3 3 0 0 0-6 0"/>
                                <path d="M12.794 21.322a2 2 0 0 1-2.207-.422l-4.244-4.243a8 8 0 1 1 13.59-4.616M16 19h6m-3-3v6"/>
                            </g>
                        </svg>
                        Add pin
                    </button>
                {/if}
            {/snippet}
        </Container>
    </div>
</div>