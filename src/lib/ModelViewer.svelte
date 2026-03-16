<script lang="ts">
    import "./tailwind.css";

    import '@google/model-viewer';
    import type {ModelViewerElement} from "@google/model-viewer";
    import type {HotspotConfiguration} from "@google/model-viewer/lib/three-components/Hotspot";
    import {onMount} from "svelte";
    import Toolbar from "$lib/common/Toolbar.svelte";

    let {
        modelURL,
        annotations = [],
        screenshotCallback = null,
        annotationCallback = null,
    }: {
        modelURL: string,
        annotations?: HotspotConfiguration[],
        screenshotCallback?: null | ((blob: Blob) => void),
        annotationCallback?: null | ((annotations: HotspotConfiguration[]) => void),
    } = $props();

    let hotspots: HotspotConfiguration[] = $state(annotations);

    let viewer: ModelViewerElement;

    let showPins = $state(true);

    let showLabels = $state(true);

    let showMenu = $state(true);

    let editing = $state(false);

    let loading = $state(true);

    // Need to update the slots manually, using an #each loop breaks the model-viewer when deleting hotspots
    $effect(() => {
        viewer.querySelectorAll('button').forEach(button => viewer.removeChild(button));

        if (showPins) {
            hotspots.forEach(hotspot => {
                const button = document.createElement('button');
                button.className = 'k-hotspot'
                button.slot = `hotspot-${hotspot.name}`
                button.dataset.visibilityAttribute = 'visible'
                button.dataset.normal = hotspot.normal
                button.dataset.position = hotspot.position

                if (showLabels && hotspot.label && !editing) {
                    const label = document.createElement('div');
                    label.className = 'k-annotation'
                    label.innerText = hotspot.label
                    button.appendChild(label)
                }

                viewer.appendChild(button)
            })
        }
    })

    function saveScreenshot() {
        if (screenshotCallback) {
            viewer.toBlob().then((blob) => {
                screenshotCallback(blob);
            })
        }
    }

    function addHotspot(hotspot: HotspotConfiguration) {
        hotspots.push(hotspot)

        if (annotationCallback) {
            annotationCallback(hotspots)
        }
    }

    function editHotspot(index: number) {
        const label = prompt("Please enter annotation name", hotspots[index].label);

        if (label !== null) {
            hotspots[index].label = label

            if (annotationCallback) {
                annotationCallback(hotspots)
            }
        }
    }

    function deleteHotspot(index: number) {
        if (confirm("Are you sure you want to delete the annotation?")) {
            hotspots.splice(index, 1)

            if (annotationCallback) {
                annotationCallback(hotspots)
            }
        }
    }

    onMount(() => {
        const baseURL = "/extra"; // FIXME
        const modelViewer: ModelViewerElement = customElements.get('model-viewer');
        modelViewer!.dracoDecoderLocation = `${baseURL}/draco@1.5.6/`
        modelViewer!.ktx2TranscoderLocation = `${baseURL}/basis-universal@2021-04-15-ba1c3e4/`
        modelViewer!.meshoptDecoderLocation = `${baseURL}/meshoptimizer@0.25.0/meshopt_decoder.js`
        modelViewer!.lottieLoaderLocation = `${baseURL}/lottie-loader/js/LottieLoader.js`

        viewer.addEventListener('click', (e) => {
            const model = viewer.positionAndNormalFromPoint(e.clientX, e.clientY)
            if (editing && model !== null) {
                const label = prompt("Please enter annotation name", "")

                if (label !== null) {
                    addHotspot({
                        name: `hotspot-${crypto.randomUUID().substring(0, 6)}`,
                        normal: model.normal.toString(),
                        position: model.position.toString(),
                        label: label
                    })
                    editing = false;
                }
            }
        })

        viewer.addEventListener('load', (e) => {
            loading = false;
        })
    })
</script>

<div class="viewers" style="aspect-ratio: 4 / 3">
    <div class="k-relative k-h-full k-bg-base-200">
    <!-- alt="..." -->
    <!-- environment-image="shared-assets/environments/moon_1k.hdr"-->
    <!--    ar-modes="webxr scene-viewer quick-look"-->
    <!--    tone-mapping="neutral"-->
    <!--    {% if resource_view.resource.thumbnail %}-->
    <!--    poster="{{ resource_view.resource.thumbnail.url }}"-->
    <!--    {% endif %}-->

        <model-viewer bind:this={viewer} src={modelURL}
                      ar camera-controls disable-tap shadow-intensity="1">
            <div slot="progress-bar"></div>
        </model-viewer>

        <Toolbar {loading} onscreenshot={saveScreenshot}>
            {#if showPins}
                {#if annotationCallback}
                    <button class="k-btn k-btn-sm k-btn-primary k-btn-square k-me-3"
                            class:k-btn-ghost={!showMenu}
                            onclick={() => showMenu = !showMenu}
                            title="Show menu" aria-label="Show menu">
                        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24"><path fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 6h11M9 12h11M9 18h11M5 6v.01M5 12v.01M5 18v.01"/></svg>
                    </button>
                {/if}
                <button class="k-btn k-btn-sm k-btn-ghost k-btn-square"
                        onclick={() => showLabels = !showLabels}
                        title="Show labels" aria-label="Show labels">
                    {#if showLabels}
                        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24"><path fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M7 7H6a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h10.52a1 1 0 0 0 .394-.081m1.86-2.137L21 12l-3.7-4.625A1 1 0 0 0 16.52 7H11M3 3l18 18"/></svg>
                    {:else}
                        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24"><path fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16.52 7H6a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h10.52a1 1 0 0 0 .78-.375L21 12l-3.7-4.625A1 1 0 0 0 16.52 7"/></svg>
                    {/if}
                </button>
            {/if}
            <button class="k-btn k-btn-sm k-btn-ghost k-btn-square"
                    class:k-btn-ghost={!showPins}
                    onclick={() => showPins = !showPins}
                    title="Show pins" aria-label="Show pins">
                {#if showPins}
                    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2"><path d="M9.442 9.432a3 3 0 0 0 4.113 4.134M15 11a3 3 0 0 0-3-3"/><path d="M17.152 17.162L13.414 20.9a2 2 0 0 1-2.827 0l-4.244-4.243a8 8 0 0 1-.476-10.794m2.18-1.82a8.003 8.003 0 0 1 10.91 10.912M3 3l18 18"/></g></svg>
                {:else}
                    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2"><path d="M9 11a3 3 0 1 0 6 0a3 3 0 0 0-6 0"/><path d="M17.657 16.657L13.414 20.9a2 2 0 0 1-2.827 0l-4.244-4.243a8 8 0 1 1 11.314 0"/></g></svg>
                {/if}
            </button>
        </Toolbar>

        {#if annotationCallback && showMenu && showPins}
            <div class="k-absolute k-w-64 k-top-12 k-right-2 k-p-2 k-flex k-flex-col k-gap-1 k-bg-base-100/50">
                {#each hotspots as hotspot, index}
                    <div class="k-flex k-items-center k-justify-between k-gap-2">
                        {#if hotspot.label?.length > 0}
                            <div class="k-truncate">
                                {hotspot.label}
                            </div>
                        {:else}
                            <div class="k-text-base-content/60">
                                &lt;no name&gt;
                            </div>
                        {/if}
                        <div class="k-flex k-gap-1">
                            <button class="k-btn k-btn-sm k-btn-square k-btn-soft k-btn-primary"
                                    title="Edit annotation" aria-label="Edit annotation"
                                    onclick={() => editHotspot(index)}>
                                <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24"><path fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 20h4L18.5 9.5a2.828 2.828 0 1 0-4-4L4 16zm9.5-13.5l4 4"/></svg>
                            </button>
                            <button class="k-btn k-btn-sm k-btn-square k-btn-soft k-btn-error"
                                    title="Delete annotation" aria-label="Delete annotation"
                                    onclick={() => deleteHotspot(index)}>
                                <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24"><path fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 7h16m-10 4v6m4-6v6M5 7l1 12a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2l1-12M9 7V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v3"/></svg>
                            </button>
                        </div>
                    </div>
                {:else}
                    <div class="k-text-center k-text-base-content/60">
                        No annotations
                    </div>
                {/each}

                <button class="k-btn k-btn-sm k-btn-square k-w-full k-mt-2"
                        class:k-btn-primary={!editing}
                        class:k-btn-secondary={editing}
                        onclick={() => editing = !editing}>
                    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2"><path d="M9 11a3 3 0 1 0 6 0a3 3 0 0 0-6 0"/><path d="M12.794 21.322a2 2 0 0 1-2.207-.422l-4.244-4.243a8 8 0 1 1 13.59-4.616M16 19h6m-3-3v6"/></g></svg>
                    Add pin
                </button>
            </div>
        {/if}
    </div>
</div>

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
            background-color: var(--color-primary);
            box-sizing: border-box;
            pointer-events: none;

            :global(.k-annotation) {
                background-color: var(--color-base-300);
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