<script lang="ts">
    import '@kitware/vtk.js/Rendering/OpenGL/Profiles/Geometry';
    import '@kitware/vtk.js/Rendering/OpenGL/Profiles/Volume';

    import {InteractionMethodsName, planeNames} from "@kitware/vtk.js/Widgets/Widgets3D/ResliceCursorWidget/Constants";
    import vtkMath from '@kitware/vtk.js/Common/Core/Math';
    import vtkResliceCursorWidget from "@kitware/vtk.js/Widgets/Widgets3D/ResliceCursorWidget";

    import {onDestroy, untrack} from "svelte";

    import {ViewMode} from "./ViewMode.js";
    import {getColor256} from "./colors.js";
    import ViewerLayout from '../ui/ViewerLayout.svelte'
    import ViewerControls from '../ui/ViewerControls.svelte'
    import ObjectList from './ObjectList.svelte'
    import Window2D from "./Window2D.svelte";
    import Window3D from "./Window3D.svelte";
    import {InterpolationMode} from '@kitware/vtk.js/Imaging/Core/AbstractImageInterpolator/Constants'
    import type {DisplayModel, DisplayVolume, LoadedScene, VolumeProps} from './types'
    import {lineHandles, sphereHandles, colorHandles, type SliceView} from './sliceView'

    let window3D = $state<ReturnType<typeof Window3D>>()
    let windowAxial = $state<ReturnType<typeof Window2D>>()
    let windowCoronal = $state<ReturnType<typeof Window2D>>()
    let windowSagittal = $state<ReturnType<typeof Window2D>>()

    let {scene, onscreenshot, startMaximized = false, onerror}: {
        scene: LoadedScene
        onscreenshot?: VolumeProps['onscreenshot']
        onerror: (cause: unknown) => void
        startMaximized?: boolean
    } = $props()

    const loaded = untrack(() => scene)
    let models = $state<DisplayModel[]>(loaded.models.map(model => {
        const hasTexture = Boolean(model.source.getPointData().getScalars())
        return {...model, params: {...model.params}, visible: true, hasTexture, showTexture: hasTexture}
    }))
    let volume = $state<DisplayVolume | undefined>(loaded.volume && {
        ...loaded.volume,
        visible: true,
        clip: {enabled: false, min: 0, max: 0, position: 0},
    })

    const sliceModes = [ViewMode.AXIAL, ViewMode.CORONAL, ViewMode.SAGITTAL]
    const panes = [ViewMode.THREE_D.label, ...(loaded.volume ? sliceModes.map(view => view.label) : [])]
    let visiblePanes = $state.raw<string[]>(panes)
    // vtk.js 38's linear reslicer reads packed RGB channels from adjacent voxels.
    const interpolationMode = loaded.volume?.params.rgb ? InterpolationMode.NEAREST : InterpolationMode.LINEAR

    let mounted = true
    let hideAxisTimeout: ReturnType<typeof setTimeout> | undefined
    onDestroy(() => {
        mounted = false
        clearTimeout(hideAxisTimeout)
        widget.delete()
    })

    async function saveScreenshot() {
        const callback = onscreenshot
        if (!callback) return
        const views: Record<string, {saveScreenshot(): Promise<string> | undefined} | undefined> = {
            '3D': window3D, Axial: windowAxial, Coronal: windowCoronal, Sagittal: windowSagittal,
        }
        const panels = visiblePanes.map(pane => views[pane])
        const images = await Promise.all(panels.map(async panel => {
            const url = await panel?.saveScreenshot()
            if (!url) throw new Error('Could not capture the volume view.')
            const image = new Image()
            image.src = url
            await image.decode()
            return image
        }))
        if (!mounted || !images.length) return

        const columns = images.length === 4 ? 2 : 1
        const rows = Math.ceil(images.length / columns)
        const widths = Array.from({length: columns}, (_, column) =>
            Math.max(...images.filter((_, i) => i % columns === column).map(image => image.naturalWidth)))
        const heights = Array.from({length: rows}, (_, row) =>
            Math.max(...images.slice(row * columns, (row + 1) * columns).map(image => image.naturalHeight)))
        const canvas = document.createElement('canvas')
        canvas.width = widths.reduce((sum, width) => sum + width, 0)
        canvas.height = heights.reduce((sum, height) => sum + height, 0)
        const context = canvas.getContext('2d')
        if (!context) return
        let y = 0
        for (let row = 0; row < rows; row++) {
            let x = 0
            for (let column = 0; column < columns; column++) {
                const image = images[row * columns + column]
                if (image) context.drawImage(image, x, y)
                x += widths[column]
            }
            y += heights[row]
        }
        const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/png'))
        if (blob && mounted) await callback(blob)
    }

    const scaleInPixels = true
    // Set size in CSS pixel space because scaleInPixels defaults to true
    const handleScale = 15
    const handleOpacity = 255

    const initialWindow = loaded.volume?.params.window ?? 4000
    const initialLevel = loaded.volume?.params.level ?? 1000

    const widget = vtkResliceCursorWidget.newInstance();
    const initialPlanesState = {...widget.getWidgetState().getPlanes()};
    const viewAttributes: SliceView[] = []

    function initWidgetState() {
        const state = widget.getWidgetState()
        for (const handle of sphereHandles(state)) {
            handle.setScale1(handleScale)
            handle.setVisible(false)
        }
        for (const line of lineHandles(state)) {
            line.setScale3(3, 3, 3)
            line.setVisible(false)
        }
        for (const handle of colorHandles(state, 'handles')) handle.setOpacity(handleOpacity)
        // Both the line and its rotation handles have the axis-in-plane label.
        planeNames.forEach((axis, i) => {
            for (const plane of planeNames) {
                if (axis === plane) continue
                for (const handle of colorHandles(state, axis + 'in' + plane)) {
                    handle.setColor3(...getColor256(i))
                }
            }
        })
        for (const center of colorHandles(state, 'center')) center.setOpacity(1)
    }

    function updateReslice(view: SliceView, resetFocalPoint: boolean, computeFocalPointOffset: boolean, updateSlider = true) {
        const modified = widget.updateReslicePlane(
            view.reslice,
            view.viewType
        );
        if (modified) {
            const resliceAxes = view.reslice.getResliceAxes();
            // Get returned modified from setter to know if we have to render
            if (resliceAxes) view.resliceActor.setUserMatrix(resliceAxes);

            if (updateSlider) {
                const planeExtremities = widget.getPlaneExtremities(
                    view.viewType
                );
                const length = Math.sqrt(
                    vtkMath.distance2BetweenPoints(planeExtremities[0], planeExtremities[1])
                );
                const dist = Math.sqrt(
                    vtkMath.distance2BetweenPoints(
                        planeExtremities[0],
                        widget.getWidgetState().getCenter()
                    )
                );
                view.slider.min = 0;
                view.slider.max = length;
                view.slider.value = dist;
            }
        }
        widget.updateCameraPoints(
            view.renderer,
            view.viewType,
            resetFocalPoint,
            computeFocalPointOffset
        )
        return modified
    }

    function updateViews() {
        viewAttributes.forEach(obj => {
            updateReslice(obj, true, true, false)
            obj.renderWindow.render()
        })
    }

    function resetCamera(only2D: boolean = false) {
        if (loaded.volume !== undefined) {
            widget.getWidgetState().setPlanes({...initialPlanesState})
            const image = widget.getWidgetState().getImage()
            if (image) widget.setCenter(image.getCenter())
            updateViews()
        }

        if (!only2D) {
            window3D?.resetCamera()
        }
    }

    function resetWindowLevel() {
        viewAttributes.forEach((v) => {
            setWindowLevel(v, initialWindow, initialLevel)
        })
    }

    function setWindowLevel(v: SliceView, window: number, level: number) {
        v.resliceActor.getProperty().setColorLevel(level)
        v.resliceActor.getProperty().setColorWindow(window)
        v.interactor.render()
    }

    function updateShift(value: number) {
        window3D?.updateShift(value)
    }

    function updateClipPlane() {
        window3D?.updateClipPlane()
    }

    function pointerEntered() {
        clearTimeout(hideAxisTimeout)

        windowAxial?.setAxisVisible(true)
    }

    function pointerLeft() {
        hideAxisTimeout = setTimeout(() => {
            windowAxial?.setAxisVisible(false)
        }, 1000)
    }

    function registerSlice(view: SliceView) {
        viewAttributes.push(view)
        if (viewAttributes.length !== sliceModes.length || !loaded.volume) return
        const image = loaded.volume.source
        try {
            initWidgetState()
            widget.setImage(image)
            widget.setScaleInPixels(scaleInPixels)

            viewAttributes.forEach(obj => {
                obj.reslice.setInputData(image)
                obj.renderer.addActor(obj.resliceActor)
                const viewType = obj.viewType

                setWindowLevel(obj, initialWindow, initialLevel)

                obj.interactor.getInteractorStyle()?.onInteractionEvent(() => {
                    const level = obj.resliceActor.getProperty().getColorLevel()
                    const window = obj.resliceActor.getProperty().getColorWindow()

                    viewAttributes.forEach((v) => {
                        if (v !== obj) {
                            setWindowLevel(v, window, level)
                        }
                    })
                })

                // No need to update plane nor refresh when interaction
                // is on current view. Plane can't be changed with interaction on current
                // view. Refreshes happen automatically with `animation`.
                // Note: Need to refresh also the current view because of adding the mouse wheel
                // to change slicer
                viewAttributes.forEach((v) => {
                    // Store the FocalPoint offset before "interacting".
                    // The offset may have been changed externally when manipulating the camera
                    // or interactorStyle.
                    v.widgetInstance.onStartInteractionEvent(() => {
                        updateReslice(obj, false, true)
                    })

                    // Interactions in other views may change current plane
                    v.widgetInstance.onInteractionEvent(
                        // canUpdateFocalPoint: Boolean which defines if the focal point can be updated because
                        // the current interaction is a rotation
                        (interactionMethodName) => {
                            const canUpdateFocalPoint =
                                interactionMethodName === InteractionMethodsName.RotateLine;
                            const activeViewType = widget
                                .getWidgetState()
                                .getActiveViewType();
                            const computeFocalPointOffset =
                                activeViewType === viewType || !canUpdateFocalPoint;
                            updateReslice(obj, false, computeFocalPointOffset)
                        }
                    )
                })

                updateReslice(obj, true, true);

                obj.renderer.resetCamera()
                obj.renderer.getActiveCamera().zoom(1.25)

                obj.interactor.render()
            })

            resetCamera(true)
        } catch (cause) {
            onerror(cause)
        }
    }

    function unregisterSlice(view: SliceView) {
        viewAttributes.splice(viewAttributes.indexOf(view), 1)
    }
</script>

{#snippet objects()}
    <ObjectList bind:models bind:volume {updateClipPlane} {updateShift} />
{/snippet}

{#snippet toolbar()}
    <ViewerControls resetCamera={() => resetCamera()}
                    resetWindowLevel={loaded.volume ? resetWindowLevel : undefined}
                    {objects}
                    capture={onscreenshot ? saveScreenshot : undefined} />
{/snippet}

{#snippet pane(name: string)}
    {#if name === ViewMode.THREE_D.label}
        <Window3D bind:models bind:volume bind:this={window3D} {onerror} />
    {:else if name === ViewMode.AXIAL.label}
        <Window2D bind:this={windowAxial} viewMode={ViewMode.AXIAL} {viewAttributes}
                  {widget} {scaleInPixels} {pointerEntered} {pointerLeft} {interpolationMode}
                  {registerSlice} {unregisterSlice} {onerror} />
    {:else if name === ViewMode.CORONAL.label}
        <Window2D bind:this={windowCoronal} viewMode={ViewMode.CORONAL} {viewAttributes}
                  {widget} {scaleInPixels} {pointerEntered} {pointerLeft} {interpolationMode}
                  {registerSlice} {unregisterSlice} {onerror} />
    {:else if name === ViewMode.SAGITTAL.label}
        <Window2D bind:this={windowSagittal} viewMode={ViewMode.SAGITTAL} {viewAttributes}
                  {widget} {scaleInPixels} {pointerEntered} {pointerLeft} {interpolationMode}
                  {registerSlice} {unregisterSlice} {onerror} />
    {/if}
{/snippet}

<ViewerLayout {panes} initialMaximized={startMaximized ? ViewMode.THREE_D.label : undefined}
              {pane} {toolbar} onlayout={names => visiblePanes = names} />
