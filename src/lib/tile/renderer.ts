import 'neuroglancer';
import 'neuroglancer/unstable/sliceview/chunk_format_handlers.js';
import { getCommonViewerState, LAYOUTS, makeNamedSliceView } from 'neuroglancer/unstable/data_panel_layout.js';
import { DisplayContext } from 'neuroglancer/unstable/display_context.js';
import { NavigationState, TrackableCrossSectionZoom } from 'neuroglancer/unstable/navigation_state.js';
import { PerspectivePanel } from 'neuroglancer/unstable/perspective_view/panel.js';
import { SliceViewPanel } from 'neuroglancer/unstable/sliceview/panel.js';
import { TrackableBoolean } from 'neuroglancer/unstable/trackable_boolean.js';
import type { TrackableValue } from 'neuroglancer/unstable/trackable_value.js';
import { getDefaultPerspectivePanelBindings, getDefaultSliceViewPanelBindings } from 'neuroglancer/unstable/ui/default_input_event_bindings.js';
import { RefCounted } from 'neuroglancer/unstable/util/disposable.js';
import { MessageSeverity } from 'neuroglancer/unstable/util/message_list.js';
import { WatchableVisibilityPriority } from 'neuroglancer/unstable/visibility_priority/frontend.js';
import { TrackableScaleBarOptions } from 'neuroglancer/unstable/widget/scale_bar.js';
import { Viewer } from 'neuroglancer/unstable/viewer.js';
import type { Dataset } from './dataset';

const sliceAxes = {
    XY: [0, 1],
    XZ: [0, 2],
    YZ: [1, 2],
} as const;
type Slice = keyof typeof sliceAxes;
export type Pane = '3D' | Slice;

const DEFAULT_3D_SAMPLES = 128;
const MAX_3D_SAMPLES = 4096;

// The shell hosts the native panels directly so their input regions and rendering always share the same bounds.
const SHELL_LAYOUT = 'viewers-tile-layout';
LAYOUTS.set(SHELL_LAYOUT, {
    factory: (container, rootElement) => Object.assign(new RefCounted(), { container, rootElement }),
});

export function openVolume(target: HTMLElement, panes: Record<Pane, HTMLDivElement>, dataset: Dataset, volumeUrl: URL,
    onPosition: (position: number[]) => void, onError: (message: string) => void,
    onStreaming: (pending: boolean) => void) {
    const display = new DisplayContext(target);
    target.classList.add('tile-viewer');
    display.canvas.style.pointerEvents = 'none';
    display.canvas.setAttribute('aria-hidden', 'true');
    const dispose = () => {
        display.dispose();
        display.gl.getExtension('WEBGL_lose_context')?.loseContext();
        display.canvas.remove();
        target.classList.remove('tile-viewer');
    };
    try {
        const viewer = display.registerDisposer(new Viewer(display, {
            element: document.createElement('div'), showLayerDialog: false, showTopBar: false, showLayerPanel: false,
            resetStateWhenEmpty: false,
        }));
        viewer.inputEventBindings.sliceView.addParent(getDefaultSliceViewPanelBindings(), Number.NEGATIVE_INFINITY);
        viewer.inputEventBindings.perspectiveView.addParent(getDefaultPerspectivePanelBindings(), Number.NEGATIVE_INFINITY);
        const { size, range, resolution } = dataset;
        const dimensions = Object.fromEntries(['x', 'y', 'z'].map((key, i) => [key, [resolution[i] * 1e-9, 'm']]));
        const extents = resolution.map((s, i) => size[i] * s / Math.min(...resolution));
        viewer.state.restoreState({
            dimensions, layout: SHELL_LAYOUT, showSlices: false, prefetch: false, showDefaultAnnotations: false,
            // Cover the dataset without spending the sampling budget on an oversized frustum.
            projectionDepth: 2 * Math.hypot(...extents),
            crossSectionBackgroundColor: '#11171c', projectionBackgroundColor: '#0a0e11',
            layers: [{ name: dataset.name, type: 'image', source: 'precomputed://' + volumeUrl.href,
                volumeRendering: 'on', volumeRenderingDepthSamples: DEFAULT_3D_SAMPLES,
                shaderControls: { normalized: { range, window: [...range].sort((a, b) => a - b) } } }],
        });

        const common = getCommonViewerState(viewer);
        // Keep the scale bar above the padded slice slider.
        const sliceScaleBarOptions = new TrackableScaleBarOptions();
        sliceScaleBarOptions.restoreState({ bottomPixelOffset: 36 });
        const panelVisibility = new Map<Pane, WatchableVisibilityPriority>();
        function panelState(name: Pane) {
            const visibility = new WatchableVisibilityPriority();
            panelVisibility.set(name, visibility);
            return {...common, visibility};
        }
        display.registerDisposer(new PerspectivePanel(display, panes['3D'], {
            ...panelState('3D'),
            navigationState: viewer.perspectiveNavigationState,
            inputEventMap: viewer.inputEventBindings.perspectiveView,
            orthographicProjection: new TrackableBoolean(false),
            showSliceViews: viewer.showPerspectiveSliceViews,
            showScaleBar: viewer.showScaleBar,
            rpc: viewer.chunkManager.rpc,
        }));
        const sliceNames = Object.keys(sliceAxes) as Slice[];
        function createSlice(name: Slice) {
            const nav = new NavigationState(
                viewer.navigationState.pose.addRef(),
                new TrackableCrossSectionZoom(viewer.displayDimensionRenderInfo.addRef()),
                viewer.navigationState.depthRange.addRef(),
            );
            const view = makeNamedSliceView({
                chunkManager: viewer.chunkManager, layerManager: viewer.layerManager,
                wireFrame: viewer.wireFrame, navigationState: nav,
            }, name.toLowerCase() as Lowercase<Slice>);
            nav.dispose();
            return view;
        }
        const slices = new Map(sliceNames.map(name => {
            const view = createSlice(name);
            return [name, display.registerDisposer(new SliceViewPanel(display, panes[name], view, {
                ...panelState(name),
                scaleBarOptions: sliceScaleBarOptions,
                navigationState: view.navigationState,
                inputEventMap: viewer.inputEventBindings.sliceView,
                showScaleBar: viewer.showScaleBar,
            }))] as const;
        }));

        const layer = viewer.layerManager.managedLayers[0]?.layer;
        const depthSamples = layer && 'volumeRenderingDepthSamplesTarget' in layer
            ? layer.volumeRenderingDepthSamplesTarget as TrackableValue<number>
            : undefined;
        if (layer) {
            const updateError = () => {
                const message = [...layer.messages].find(m => m.severity === MessageSeverity.error)?.message;
                if (message) onError(message);
            };
            viewer.registerDisposer(layer.messages.changed.add(updateError));
            updateError();
        }

        function sliceScale(name: Slice, width: number, height: number) {
            const [horizontal, vertical] = sliceAxes[name];
            return 1.1 * Math.max(extents[horizontal] / width, extents[vertical] / height);
        }
        let fittedProjectionScale: number;
        function resetView() {
            viewer.position.restoreState(size.map(n => Math.floor(n / 2) + 0.5));
            viewer.crossSectionOrientation.reset();
            viewer.projectionOrientation.restoreState([-0.24, 0.32, 0.08, 0.913]);
            const visibleSlice = sliceNames.map(name => panes[name]).find(pane => pane.clientWidth > 0 && pane.clientHeight > 0);
            const w = Math.max(1, visibleSlice?.clientWidth || target.clientWidth / 2);
            const h = Math.max(1, visibleSlice?.clientHeight || target.clientHeight / 2);
            for (const [name, panel] of slices) {
                const { clientWidth, clientHeight } = panes[name];
                panel.navigationState.zoomFactor.value = sliceScale(name, clientWidth || w, clientHeight || h);
            }
            const view3D = panes['3D'];
            fittedProjectionScale = Math.max(...extents) * 1.65
                * Math.max(1, (view3D.clientHeight || h) / (view3D.clientWidth || w));
            viewer.projectionScale.value = fittedProjectionScale;
            if (depthSamples) depthSamples.value = DEFAULT_3D_SAMPLES;
        }
        resetView();
        if (depthSamples) {
            viewer.registerDisposer(viewer.projectionScale.changed.add(() => {
                // Apply the same sampling budget to toolbar, wheel, keyboard, and pinch zoom.
                const zoom = fittedProjectionScale / viewer.projectionScale.value;
                const samples = DEFAULT_3D_SAMPLES * zoom ** (Math.log(2) / Math.log(1.25));
                depthSamples.value = Math.round(Math.max(DEFAULT_3D_SAMPLES, Math.min(MAX_3D_SAMPLES, samples)));
            }));
        }

        const updatePosition = () => onPosition(Array.from(viewer.position.value, Math.floor));
        viewer.registerDisposer(viewer.position.changed.add(updatePosition));
        updatePosition();

        // Native readiness considers the chunks for the current views and pyramid levels.
        display.registerDisposer(display.updateFinished.add(() => onStreaming(!viewer.isReady())));

        return {
            dispose, resetView,
            screenshot() {
                // Capture immediately after drawing, before WebGL clears its drawing buffer.
                display.draw();
                return new Promise<Blob>((resolve, reject) => {
                    display.canvas.toBlob(blob => {
                        if (blob) resolve(blob);
                        else reject(new Error('Could not capture the tiled volume.'));
                    }, 'image/png');
                });
            },
            setVisiblePanes(visible: readonly string[]) {
                for (const [name, visibility] of panelVisibility) {
                    visibility.value = visible.includes(name) ? WatchableVisibilityPriority.VISIBLE : WatchableVisibilityPriority.IGNORED;
                }
            },
            setSlice(axis: number, index: number) {
                const coords = viewer.position.value.slice();
                coords[axis] = Math.max(0, Math.min(size[axis] - 1, Math.floor(index))) + 0.5;
                viewer.position.value = coords;
            },
            zoom(pane: Pane, factor: number) {
                const navigation = pane === '3D' ? viewer.perspectiveNavigationState : slices.get(pane)!.navigationState;
                navigation.zoomBy(factor);
            },
            setContrast(range: [number, number]) {
                if (layer && 'shaderControlState' in layer) {
                    const controls = layer.shaderControlState as { restoreState(value: unknown): void };
                    controls.restoreState({ normalized: { range, window: [...range].sort((a, b) => a - b) } });
                }
            },
        };
    } catch (error) {
        dispose();
        throw error;
    }
}
