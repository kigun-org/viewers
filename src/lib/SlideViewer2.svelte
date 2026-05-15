<script lang="ts">
    import BaseViewer from "$lib/base/BaseViewer.svelte";
    import type {ToolbarAction} from "$lib/base/types.js";

    let {
        screenshotCallback
    }: {
        screenshotCallback?: (image: Blob) => Promise<boolean>
    } = $props();

    let annotationsList = $state(['a', 'b']);

    let annotationCallback = $state(false);

    let showLabels = $state(true)
    let showPins = $state(annotationsList.length > 0 || !!annotationCallback);

    const actions: ToolbarAction[][] = $derived([
        [
            {
                name: showLabels ? "Hide labels" : "Show labels",
                active: showLabels,
                hidden: !showPins || annotationsList.length === 0,
                onclick: () => new Promise((resolve) => {
                    showLabels = !showLabels;
                    console.log("Show/hide labels updated", showLabels);
                    resolve(true)
                }),
                icon: showLabels ?
                    `<path fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                  d="M16.52 7H6a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h10.52a1 1 0 0 0 .78-.375L21 12l-3.7-4.625A1 1 0 0 0 16.52 7"/>`
                    :
                    `<path fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                  d="M7 7H6a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h10.52a1 1 0 0 0 .394-.081m1.86-2.137L21 12l-3.7-4.625A1 1 0 0 0 16.52 7H11M3 3l18 18"/>`
            },
            {
                name: showPins ? "Hide pins" : "Show pins",
                active: showPins,
                hidden: annotationsList.length === 0,
                onclick: () => new Promise((resolve) => {
                    showPins = !showPins;
                    console.log("Show/hide pins updated", showPins);
                    resolve(true)
                }),
                icon: showPins ?
                    `<g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"
                       stroke-width="2">
                        <path d="M9 11a3 3 0 1 0 6 0a3 3 0 0 0-6 0"/>
                        <path d="M17.657 16.657L13.414 20.9a2 2 0 0 1-2.827 0l-4.244-4.243a8 8 0 1 1 11.314 0"/>
                    </g>`
                    :
                    `<g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"
                       stroke-width="2">
                        <path d="M9.442 9.432a3 3 0 0 0 4.113 4.134M15 11a3 3 0 0 0-3-3"/>
                        <path d="M17.152 17.162L13.414 20.9a2 2 0 0 1-2.827 0l-4.244-4.243a8 8 0 0 1-.476-10.794m2.18-1.82a8.003 8.003 0 0 1 10.91 10.912M3 3l18 18"/>
                    </g>`
            }
        ],
        [
            {
                name: "Zoom in",
                onclick: () => {
                    console.log("Zoom in clicked");
                    return new Promise((resolve) => {
                        setTimeout(() => {
                            console.log("Zoomed in.");
                            resolve(true)
                        }, 500)
                    })
                },
                icon: `<path stroke-linecap="round" stroke-linejoin="round" d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607ZM10.5 7.5v6m3-3h-6" />`
            },
            {
                name: "Zoom out",
                onclick: () => {
                    console.log("Zoom out clicked");
                    return new Promise((resolve) => {
                        setTimeout(() => {
                            console.log("Zoomed out.");
                            resolve(true)
                        }, 500)
                    })
                },
                icon: `<path stroke-linecap="round" stroke-linejoin="round" d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607ZM13.5 10.5h-6" />`
            }
        ],
    ])
</script>

<div class="viewers" style="aspect-ratio: 4 / 3; width: 48rem; height: 36rem">
    <div class="k-relative k-bg-base-200 k-h-full">
        <BaseViewer {actions} screenshotCallback={screenshotCallback}
                    showMenuButton={(annotationsList.length > 0 || annotationCallback) && showPins}>
            <div class="k-h-full k-bg-blue-300">
            </div>

            {#snippet menu()}
                <ul>
                    {#each annotationsList as annotation}
                        <li>{annotation}</li>
                    {:else}
                        <li>No annotations.</li>
                    {/each}
                </ul>
            {/snippet}
        </BaseViewer>
    </div>
</div>