<script lang="ts">
    import {onMount} from 'svelte';
    import type {ModelViewerElement} from '@google/model-viewer';
    import type {Annotation} from '$lib/types';

    let {
        modelURL,
        posterURL,
        name,
        baseURL = '',
        annotations,
        visible,
        showLabels,
        placingPin,
        onload,
        onerror,
        oncreate,
    }: {
        modelURL: string;
        posterURL?: string;
        name?: string;
        baseURL?: string;
        annotations: readonly Annotation[];
        visible: boolean;
        showLabels: boolean;
        placingPin: boolean;
        onload: () => void;
        onerror: (message: string) => void;
        oncreate: (annotation?: Annotation) => void;
    } = $props();

    let initialized = $state(false);
    let viewer = $state<ModelViewerElement>();

    export function resetCamera() {
        if (!viewer) return;
        viewer.cameraOrbit = '0deg 75deg 105%';
        viewer.cameraTarget = 'auto auto auto';
        viewer.fieldOfView = 'auto';
    }

    export function screenshot() {
        if (!viewer?.loaded) throw new Error('The model is not ready to capture.');
        return viewer.toBlob({mimeType: 'image/png'});
    }

    onMount(() => {
        let mounted = true;
        void import('@google/model-viewer').then(({ModelViewerElement}) => {
            if (!mounted) return;
            const base = baseURL.replace(/\/$/, '');
            ModelViewerElement.dracoDecoderLocation = `${base}/draco@1.5.6/`;
            ModelViewerElement.ktx2TranscoderLocation = `${base}/basis-universal@2021-04-15-ba1c3e4/`;
            ModelViewerElement.meshoptDecoderLocation = `${base}/meshoptimizer@0.25.0/meshopt_decoder.js`;
            ModelViewerElement.lottieLoaderLocation = `${base}/lottie-loader/js/LottieLoader.js`;
            initialized = true;
        }).catch((cause: unknown) => {
            if (!mounted) return;
            onerror(cause instanceof Error ? `Could not initialize the 3D model viewer: ${cause.message}`
                : 'Could not initialize the 3D model viewer.');
        });
        return () => { mounted = false; };
    });

    function connect(element: ModelViewerElement) {
        const listeners = new AbortController();
        const {signal} = listeners;
        element.addEventListener('load', () => onload(), {signal});
        element.addEventListener('error', event => {
            const detail: {type?: string; sourceError?: {message?: string}} | undefined =
                event instanceof CustomEvent ? event.detail : undefined;
            const message = detail?.type === 'webglcontextlost'
                ? 'The 3D context was lost. Reload the page to retry.'
                : `Could not load the 3D model${detail?.sourceError?.message ? `: ${detail.sourceError.message}` : '.'}`;
            onerror(message);
        }, {signal});
        element.addEventListener('click', event => {
            if (!placingPin || event.composedPath().some(node => node instanceof HTMLButtonElement)) return;
            const model = element.positionAndNormalFromPoint(event.clientX, event.clientY);
            if (!model) return;
            const label = prompt('Please enter annotation name', '');
            oncreate(label === null ? undefined : {
                id: crypto.randomUUID(),
                motivation: 'identifying',
                body: {value: label.trim()},
                selector: {
                    normal: model.normal.toString(),
                    position: model.position.toString(),
                },
            });
        }, {signal});
        return () => listeners.abort();
    }

    $effect(() => {
        if (!viewer) return;
        // model-viewer registers hotspots when its direct children are added or removed.
        viewer.querySelectorAll(':scope > .hotspot').forEach(pin => pin.remove());
        if (!visible) return;
        for (const annotation of annotations) {
            const selector = annotation.selector;
            if (!selector || typeof selector !== 'object' || !('normal' in selector) || !('position' in selector) ||
                typeof selector.normal !== 'string' || typeof selector.position !== 'string') continue;

            const pin = document.createElement('div');
            pin.className = 'hotspot';
            pin.slot = `hotspot-${annotation.id}`;
            pin.dataset.visibilityAttribute = 'visible';
            pin.dataset.normal = selector.normal;
            pin.dataset.position = selector.position;

            if (showLabels && !placingPin && annotation.body?.value) {
                const label = document.createElement('span');
                label.className = 'hotspot-label';
                label.textContent = annotation.body.value;
                pin.append(label);
            }

            viewer.append(pin);
        }
    });
</script>

{#if initialized}
    <model-viewer ar ar-modes="webxr scene-viewer quick-look"
                  bind:this={viewer} {@attach connect}
                  camera-controls disable-tap
                  loading="eager"
                  shadow-intensity="1"
                  src={modelURL}
                  poster={posterURL}
                  alt={name || '3D model'}
                  tone-mapping="neutral">
        <div slot="progress-bar"></div>
    </model-viewer>
{/if}

<style>
    model-viewer {
        height: 100%;
        width: 100%;
    }

    model-viewer :global(.hotspot) {
        border-radius: 50%;
        width: 16px;
        height: 16px;
        background-color: var(--color-accent);
        pointer-events: none;
    }

    model-viewer :global(.hotspot-label) {
        background-color: color-mix(in srgb, var(--color-base-100) 90%, transparent);
        color: var(--color-base-content);
        position: absolute;
        transform: translate(10px, 10px);
        border-radius: 10px;
        padding: 10px;
        transition: opacity 0.2s;
    }

    model-viewer :global(.hotspot:not([data-visible])) {
        opacity: 0.4;
    }

    model-viewer :global(.hotspot:not([data-visible]) .hotspot-label) {
        opacity: 0;
    }
</style>
