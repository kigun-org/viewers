<script lang="ts">
    import "./tailwind.css";

    import '@google/model-viewer';
    import type {ModelViewerElement} from "@google/model-viewer";
    import type {HotspotConfiguration} from "@google/model-viewer/lib/three-components/Hotspot";
    import {onMount} from "svelte";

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
    <div class="k-relative k-h-full k-bg-base-300">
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
        <div class="k-absolute k-w-full k-top-0 k-p-1 k-flex k-justify-end k-gap-1 k-bg-base-200/70">
            {#if loading}
                <span class="k-loading k-loading-spinner k-loading-sm k-me-5 k-text-base-content/50"></span>
            {/if}

            {#if showPins}
                {#if annotationCallback}
                    <button class="k-btn k-btn-sm k-btn-primary k-btn-square"
                            class:k-btn-ghost={!showMenu}
                            onclick={() => showMenu = !showMenu}
                            title="Show menu" aria-label="Show menu">
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5"
                             stroke="currentColor" class="k-size-5">
                            <path stroke-linecap="round" stroke-linejoin="round"
                                  d="M8.25 6.75h12M8.25 12h12m-12 5.25h12M3.75 6.75h.007v.008H3.75V6.75Zm.375 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0ZM3.75 12h.007v.008H3.75V12Zm.375 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Zm-.375 5.25h.007v.008H3.75v-.008Zm.375 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Z"/>
                        </svg>
                    </button>
                {/if}
                <button class="k-btn k-btn-sm k-btn-primary k-btn-square"
                        class:k-btn-ghost={!showLabels}
                        onclick={() => showLabels = !showLabels}
                        title="Show labels" aria-label="Show labels">
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5"
                         stroke="currentColor" class="k-size-5">
                        <path stroke-linecap="round" stroke-linejoin="round"
                              d="M9.568 3H5.25A2.25 2.25 0 0 0 3 5.25v4.318c0 .597.237 1.17.659 1.591l9.581 9.581c.699.699 1.78.872 2.607.33a18.095 18.095 0 0 0 5.223-5.223c.542-.827.369-1.908-.33-2.607L11.16 3.66A2.25 2.25 0 0 0 9.568 3Z"/>
                        <path stroke-linecap="round" stroke-linejoin="round" d="M6 6h.008v.008H6V6Z"/>
                    </svg>
                </button>
            {/if}
            <button class="k-btn k-btn-sm k-btn-primary k-btn-square"
                    class:k-btn-ghost={!showPins}
                    onclick={() => showPins = !showPins}
                    title="Show pins" aria-label="Show pins">
                <svg class="k-size-5" fill="none" stroke="currentColor" stroke-width="1.5"
                     viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                    <path d="M15 10.5a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" stroke-linecap="round" stroke-linejoin="round"/>
                    <path d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1 1 15 0Z"
                          stroke-linecap="round"
                          stroke-linejoin="round"/>
                </svg>
            </button>
            {#if screenshotCallback}
                <button class="k-btn k-btn-sm k-btn-primary k-btn-square k-ms-2" title="Screenshot" aria-label="Screenshot"
                        onclick={saveScreenshot}>
                    <svg class="k-size-5" fill="none" stroke="currentColor" stroke-width="1.5"
                         viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                        <path d="M6.827 6.175A2.31 2.31 0 0 1 5.186 7.23c-.38.054-.757.112-1.134.175C2.999 7.58 2.25 8.507 2.25 9.574V18a2.25 2.25 0 0 0 2.25 2.25h15A2.25 2.25 0 0 0 21.75 18V9.574c0-1.067-.75-1.994-1.802-2.169a47.865 47.865 0 0 0-1.134-.175 2.31 2.31 0 0 1-1.64-1.055l-.822-1.316a2.192 2.192 0 0 0-1.736-1.039 48.774 48.774 0 0 0-5.232 0 2.192 2.192 0 0 0-1.736 1.039l-.821 1.316Z"
                              stroke-linecap="round"
                              stroke-linejoin="round"/>
                        <path d="M16.5 12.75a4.5 4.5 0 1 1-9 0 4.5 4.5 0 0 1 9 0ZM18.75 10.5h.008v.008h-.008V10.5Z"
                              stroke-linecap="round"
                              stroke-linejoin="round"/>
                    </svg>
                </button>
            {/if}
        </div>
        {#if annotationCallback && showMenu && showPins}
            <div class="k-absolute k-w-64 k-top-12 k-right-2 k-p-2 k-flex k-flex-col k-gap-1 k-bg-base-200/70">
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
                                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5"
                                     stroke="currentColor" class="k-size-4">
                                    <path stroke-linecap="round" stroke-linejoin="round"
                                          d="m16.862 4.487 1.687-1.688a1.875 1.875 0 1 1 2.652 2.652L6.832 19.82a4.5 4.5 0 0 1-1.897 1.13l-2.685.8.8-2.685a4.5 4.5 0 0 1 1.13-1.897L16.863 4.487Zm0 0L19.5 7.125"/>
                                </svg>
                            </button>
                            <button class="k-btn k-btn-sm k-btn-square k-btn-soft k-btn-error"
                                    title="Delete annotation" aria-label="Delete annotation"
                                    onclick={() => deleteHotspot(index)}>
                                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5"
                                     stroke="currentColor" class="k-size-4">
                                    <path stroke-linecap="round" stroke-linejoin="round"
                                          d="m14.74 9-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 0 1-2.244 2.077H8.084a2.25 2.25 0 0 1-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 0 0-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 0 1 3.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 0 0-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 0 0-7.5 0"/>
                                </svg>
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
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5"
                         stroke="currentColor" class="k-size-5">
                        <path stroke-linecap="round" stroke-linejoin="round" d="M12 4.5v15m7.5-7.5h-15"/>
                    </svg>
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