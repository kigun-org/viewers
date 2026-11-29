<script lang="ts">
    import '@kitware/vtk.js/Rendering/OpenGL/Profiles/Geometry';
    import '@kitware/vtk.js/Rendering/OpenGL/Profiles/Volume';

    import {InteractionMethodsName, planeNames} from "@kitware/vtk.js/Widgets/Widgets3D/ResliceCursorWidget/Constants";
    import vtkMath from '@kitware/vtk.js/Common/Core/Math';
    import vtkResliceCursorWidget from "@kitware/vtk.js/Widgets/Widgets3D/ResliceCursorWidget";

    import {onMount, onDestroy, untrack} from "svelte";

    import {ViewMode} from "./ViewMode.js";
    import {getColor256} from "./colors.js";
    import ToolbarGlobal from "./ToolbarGlobal.svelte";
    import Window2D from "./Window2D.svelte";
    import Window3D from "./Window3D.svelte";
    import vtkImageData from "@kitware/vtk.js/Common/DataModel/ImageData.js";
    import vtkDataArray from "@kitware/vtk.js/Common/Core/DataArray.js";
    import type {DisplayModel, DisplayVolume, LoadedScene, VolumeProps} from './types'
    import {lineHandles, sphereHandles, colorHandles, type SliceView} from './sliceView'

    let window3D = $state<ReturnType<typeof Window3D>>()
    let windowAxial = $state<ReturnType<typeof Window2D>>()
    let windowCoronal = $state<ReturnType<typeof Window2D>>()
    let windowSagittal = $state<ReturnType<typeof Window2D>>()

    let {scene, screenshotCallback, startMaximized = false}: {
        scene: LoadedScene
        screenshotCallback?: VolumeProps['screenshotCallback']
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

    // svelte-ignore state_referenced_locally
    let maximized = $state.raw<ViewMode | null>((startMaximized || volume === undefined) ? ViewMode.THREE_D : null)

    /* Only show 2D views if viewing a volume */
    const show2D = loaded.volume !== undefined

    /* Show object list if more than one model/volume is loaded */
    let objectListVisible = loaded.models.length > 1 || show2D

    async function saveScreenshot() {
        if (!screenshotCallback) return
        const callback = screenshotCallback
        const views = {Axial: windowAxial, Coronal: windowCoronal, Sagittal: windowSagittal, '3D': window3D}
        const panels = maximized ? [views[maximized.label]] : [windowAxial, window3D, windowCoronal, windowSagittal]
        const images: HTMLImageElement[] = []
        for (const panel of panels) {
            const url = await panel?.saveScreenshot()
            if (!url) return
            const image = new Image()
            image.src = url
            await image.decode()
            images.push(image)
        }
        const columns = images.length === 1 ? 1 : 2
        const {width, height} = images[0]
        const canvas = document.createElement('canvas')
        canvas.width = width * columns
        canvas.height = height * columns
        const context = canvas.getContext('2d')
        if (!context) return
        context.imageSmoothingEnabled = false
        images.forEach((image, i) => context.drawImage(image, (i % columns) * width, Math.floor(i / columns) * height))
        canvas.toBlob(blob => { if (blob) callback(blob) }, 'image/png')
    }

    let hideAxisTimeout: ReturnType<typeof setTimeout> | undefined
    onDestroy(() => clearTimeout(hideAxisTimeout))
    const scaleInPixels = true
    // Set size in CSS pixel space because scaleInPixels defaults to true
    const handleScale = 15
    const handleOpacity = 255

    let initialWindow = 4000
    let initialLevel = 1000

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
        if (volume !== undefined) {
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

    onMount(() => {
        if (volume !== undefined) {
            initialWindow = volume.params.window
            initialLevel = volume.params.level

            initWidgetState()

            // Make a grayscale copy for the 2D windows,
            // which can't seem to display a color image
            let ds = volume.source
            if (volume.params && volume.params.rgb) {
                const scalars = ds.getPointData().getScalars();
                const size = scalars.getNumberOfTuples();
                const rawArray = scalars.getData();
                const targetTupleSize = 1;
                const rgba = new Uint8ClampedArray(size * targetTupleSize);
                for (let i = 0; i < size; i++) {
                    const offsetSrc = i * 3;
                    const offsetDst = i * targetTupleSize;
                    // From ImageJ:
                    // gray=(r+g+b)/3
                    // Weighted RGB: gray=0.299red+0.587green+0.114blue
                    const l =
                        0.333 * rawArray[offsetSrc + 0] +
                        0.334 * rawArray[offsetSrc + 1] +
                        0.333 * rawArray[offsetSrc + 2];

                    rgba[offsetDst + 0] = rawArray[offsetSrc + 0];
                    rgba[offsetDst + 1] = rawArray[offsetSrc + 1];
                    rgba[offsetDst + 2] = rawArray[offsetSrc + 2];
                    rgba[offsetDst + 3] = l;
                }

                const newScalarWithLuminance = vtkDataArray.newInstance({
                    name: 'rgba',
                    values: rgba,
                    numberOfComponents: targetTupleSize,
                });

                const imageLuminance = vtkImageData.newInstance({
                    extent: ds.getExtent(),
                    origin: ds.getOrigin(),
                    spacing: ds.getSpacing()
                })

                // Replace png RGB by RGBA with luminance
                imageLuminance.getPointData().setScalars(newScalarWithLuminance);
                ds = imageLuminance
            }
            widget.setImage(ds)

            widget.setScaleInPixels(scaleInPixels) // On change: viewAttributes.forEach((obj) => { obj.interactor.render() })

            viewAttributes.forEach(obj => {
                obj.reslice.setInputData(ds)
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
        }
    })
</script>

<div class="k-relative k-w-full k-h-full">
    <div class="k-grid k-grid-cols-2">
        <Window3D bind:models={models} bind:maximized={maximized} bind:this={window3D}
                  bind:volume={volume} showToolbar={show2D}/>
        {#if show2D}
            <Window2D bind:this={windowAxial} bind:maximized={maximized} {scaleInPixels}
                      {pointerEntered} {pointerLeft}
                      {viewAttributes} viewMode={ViewMode.AXIAL} {widget}/>
            <Window2D bind:this={windowCoronal} bind:maximized={maximized} {scaleInPixels}
                      {pointerEntered} {pointerLeft}
                      {viewAttributes} viewMode={ViewMode.CORONAL} {widget}/>
            <Window2D bind:this={windowSagittal} bind:maximized={maximized} {scaleInPixels}
                      {pointerEntered} {pointerLeft}
                      {viewAttributes} viewMode={ViewMode.SAGITTAL} {widget}/>
        {/if}
    </div>
    <ToolbarGlobal bind:models={models} bind:volume={volume} {objectListVisible}
                   {resetCamera} {resetWindowLevel} screenshot={saveScreenshot}
                   {updateShift} {updateClipPlane}
                   showWindowLevelButton={show2D}
                   showScreenshotButton={Boolean(screenshotCallback)}
                   toolbarBackground={!show2D}/>
</div>