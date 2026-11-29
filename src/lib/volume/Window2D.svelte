<script lang="ts">
    import '@kitware/vtk.js/Rendering/OpenGL/Profiles/Geometry';
    import '@kitware/vtk.js/Rendering/OpenGL/Profiles/Glyph';
    import '@kitware/vtk.js/Rendering/OpenGL/Profiles/Volume';

    import vtkGenericRenderWindow from '@kitware/vtk.js/Rendering/Misc/GenericRenderWindow';

    import vtkImageReslice from '@kitware/vtk.js/Imaging/Core/ImageReslice';
    import vtkInteractorStyleImage from "@kitware/vtk.js/Interaction/Style/InteractorStyleImage";

    import vtkImageMapper from "@kitware/vtk.js/Rendering/Core/ImageMapper";
    import vtkImageSlice from "@kitware/vtk.js/Rendering/Core/ImageSlice";

    import vtkOrientationMarkerWidget from "@kitware/vtk.js/Interaction/Widgets/OrientationMarkerWidget";
    import vtkAnnotatedCubeActor from "@kitware/vtk.js/Rendering/Core/AnnotatedCubeActor";
    import {SlabMode} from "@kitware/vtk.js/Imaging/Core/ImageReslice/Constants";

    import {InterpolationMode} from "@kitware/vtk.js/Imaging/Core/AbstractImageInterpolator/Constants";
    import vtkWidgetManager from "@kitware/vtk.js/Widgets/Core/WidgetManager";
    import vtkInteractorStyleTrackballCamera from "@kitware/vtk.js/Interaction/Style/InteractorStyleTrackballCamera";
    import {CaptureOn} from "@kitware/vtk.js/Widgets/Core/WidgetManager/Constants";
    import {getColorRGBString} from "./colors.js";

    import {onMount} from 'svelte'

    import {ViewMode} from "./ViewMode.js";
    import ToolbarLocal from "./ToolbarLocal.svelte";
    import vtkMath from "@kitware/vtk.js/Common/Core/Math.js";

    import type {vtkResliceCursorWidget} from '@kitware/vtk.js/Widgets/Widgets3D/ResliceCursorWidget'
    import {planeNames, viewTypeToPlaneName} from '@kitware/vtk.js/Widgets/Widgets3D/ResliceCursorWidget/Constants'
    import type {RGBColor, Vector3} from '@kitware/vtk.js/types'
    import {viewBackground} from './colors'
    import type {SliceMode} from './ViewMode'
    import {lineHandles, sphereHandles, type SliceView} from './sliceView'

    let {
        viewMode,
        maximized = $bindable(),
        viewAttributes,
        widget,

        // On change: viewAttributes.forEach((obj) => { obj.interactor.render() }),
        scaleInPixels,

        pointerEntered,
        pointerLeft,

        backgroundColor = viewBackground,

        translationEnabled = true,
        rotationEnabled = true,
        keepOrthogonality = true,

        // [SlabMode.MIN, SlabMode.MAX, SlabMode.MEAN, SlabMode.SUM]
        slabMode = SlabMode.MEAN,
        slabNumberOfSlices = 1,
        // const maxSlabNumberOfSlices = vec3.length(image.getDimensions()) // set max number of slices to slider.

        // [InterpolationMode.NEAREST, InterpolationMode.LINEAR, InterpolationMode.CUBIC]
        interpolationMode = InterpolationMode.LINEAR,
        windowLevelEnabled = true
    }: {
        viewMode: SliceMode
        maximized: ViewMode | null
        viewAttributes: SliceView[]
        widget: vtkResliceCursorWidget
        scaleInPixels: boolean
        pointerEntered: () => void
        pointerLeft: () => void
        backgroundColor?: RGBColor
        translationEnabled?: boolean
        rotationEnabled?: boolean
        keepOrthogonality?: boolean
        slabMode?: SlabMode
        slabNumberOfSlices?: number
        interpolationMode?: InterpolationMode
        windowLevelEnabled?: boolean
    } = $props();

    let element: HTMLDivElement

    let view: SliceView | undefined

    let sliderState = $state({min: 0, max: 0, value: 0})

    function updateSliderValue(newValue: number) {
        const plane = widget.getWidgetState().getPlanes()[viewMode.viewType]
        if (!view || !plane) return
        const dirProj = plane.normal
        const planeExtremities = widget.getPlaneExtremities(viewMode.viewType)
        const newCenter = vtkMath.multiplyAccumulate(
            planeExtremities[0],
            dirProj,
            newValue,
            [0, 0, 0] as Vector3
        )
        widget.setCenter(newCenter)
        view.widgetInstance.invokeInteractionEvent(
            view.widgetInstance.getActiveInteraction()
        )
        viewAttributes.forEach((obj) => {
            obj.interactor.render()
        })
    }

    export function saveScreenshot() {
        return view?.renderWindow.captureImages()[0]
    }

    const appCursorStyles = {
        translateCenter: 'move',
        rotateLine: 'alias',
        translateAxis: 'pointer',
        default: 'default',
    }

    function createAxes() {
        const result = vtkAnnotatedCubeActor.newInstance();
        result.setDefaultStyle({
            fontStyle: 'bold',
            fontFamily: 'Arial',
            fontColor: 'black',
            fontSizeScale: (res) => res / 2,
            faceRotation: 0,
            edgeThickness: 0.1,
            edgeColor: 'black',
            resolution: 400,
        });
        result.setXPlusFaceProperty({
            text: 'L',
            faceRotation: 90,
            faceColor: getColorRGBString(0),
        });
        result.setXMinusFaceProperty({
            text: 'R',
            faceRotation: -90,
            faceColor: getColorRGBString(0),
        });
        result.setYPlusFaceProperty({
            text: 'P',
            faceRotation: 180,
            faceColor: getColorRGBString(1),
        });
        result.setYMinusFaceProperty({
            text: 'A',
            faceColor: getColorRGBString(1),
        });
        result.setZPlusFaceProperty({
            text: 'S',
            faceColor: getColorRGBString(2),
        });
        result.setZMinusFaceProperty({
            text: 'I',
            faceColor: getColorRGBString(2),
        });

        return result
    }

    function handlePointerEnter() {
        pointerEntered()
        const widgetState = widget.getWidgetState()

        for (const plane of planeNames) {
            const scale = plane === viewTypeToPlaneName[viewMode.viewType] ? 3 : 0.75
            for (const line of lineHandles(widgetState, plane)) line.setScale3(scale, scale, scale)
        }

        viewAttributes.forEach((obj) => {
            obj.interactor.render()
        })
    }

    function handlePointerLeave() {
        pointerLeft()
        const widgetState = widget.getWidgetState()

        for (const line of lineHandles(widgetState)) line.setScale3(0.75, 0.75, 0.75)

        viewAttributes.forEach((obj) => {
            obj.interactor.render()
        })
    }

    export function setAxisVisible(visible: boolean) {
        const state = widget.getWidgetState()
        for (const handle of [...lineHandles(state), ...sphereHandles(state)]) {
            handle.setVisible(visible)
        }
        for (const obj of viewAttributes) {
            obj.reslice.setInterpolationMode(visible ? InterpolationMode.NEAREST : interpolationMode)
            obj.interactor.render()
        }
    }

    onMount(() => {
        const grw = vtkGenericRenderWindow.newInstance()
        grw.setContainer(element)
        grw.resize()

        const renderer = grw.getRenderer()
        const interactor = grw.getInteractor()
        renderer.getActiveCamera().setParallelProjection(true)
        renderer.setBackground(...backgroundColor)
        interactor.setInteractorStyle(windowLevelEnabled
            ? vtkInteractorStyleImage.newInstance()
            : vtkInteractorStyleTrackballCamera.newInstance())
        interactor.onPointerEnter(handlePointerEnter)
        interactor.onPointerLeave(handlePointerLeave)

        const widgetManager = vtkWidgetManager.newInstance()
        widgetManager.setRenderer(renderer)
        const widgetInstance = widgetManager.addWidget(widget, viewMode.viewType)
        if (!widgetInstance) {
            widgetManager.delete()
            grw.delete()
            throw new Error('Could not attach the reslice cursor to the slice view.')
        }
        widgetInstance.setEnableTranslation(translationEnabled)
        widgetInstance.setEnableRotation(rotationEnabled)
        widgetInstance.setScaleInPixels(scaleInPixels)
        widgetInstance.setKeepOrthogonality(keepOrthogonality)
        widgetInstance.setCursorStyles(appCursorStyles)
        widgetManager.enablePicking()
        // Use to update all renderers buffer when actors are moved
        widgetManager.setCaptureOn(CaptureOn.MOUSE_MOVE)

        const reslice = vtkImageReslice.newInstance()
        reslice.setSlabMode(slabMode) // On change: updateViews()
        reslice.setSlabNumberOfSlices(slabNumberOfSlices) // On change: updateViews()
        reslice.setInterpolationMode(interpolationMode)
        reslice.setTransformInputSampling(false)
        reslice.setAutoCropOutput(true)
        reslice.setOutputDimensionality(2)

        const resliceMapper = vtkImageMapper.newInstance()
        resliceMapper.setInputConnection(reslice.getOutputPort())
        resliceMapper.setPreferSizeOverAccuracy(true)

        const resliceActor = vtkImageSlice.newInstance()
        resliceActor.setMapper(resliceMapper)

        const orientationWidget = vtkOrientationMarkerWidget.newInstance({actor: createAxes(), interactor})
        orientationWidget.setEnabled(true)
        orientationWidget.setViewportCorner(
            vtkOrientationMarkerWidget.Corners.BOTTOM_RIGHT
        )
        orientationWidget.setViewportSize(0.15)
        orientationWidget.setMinPixelSize(100) // 50
        orientationWidget.setMaxPixelSize(300) // 200

        const componentState: SliceView = {
            viewType: viewMode.viewType, renderer, interactor, renderWindow: grw.getRenderWindow(),
            reslice, resliceActor, widgetInstance, slider: sliderState,
        }
        view = componentState
        viewAttributes.push(componentState)
        return () => {
            view = undefined
            viewAttributes.splice(viewAttributes.indexOf(componentState), 1)
            orientationWidget.delete()
            widgetManager.delete()
            grw.delete()
        }
    })
</script>

<div class="k-relative"
     class:maximized={maximized === viewMode}
     class:k-hidden={maximized !== null && maximized !== viewMode}>

    <div bind:this={element} style="min-height: 200px; aspect-ratio: 4 / 3"></div>

    <ToolbarLocal viewMode={viewMode} bind:maximized={maximized} />

    <div class="k-absolute k-bottom-0 k-left-0 k-right-0 k-px-1 k-pt-1 k-bg-base-200/90">
        <input type="range" class="k-range k-range-xs k-w-full"
               min={sliderState.min} max={sliderState.max} bind:value={() => sliderState.value, updateSliderValue}/>
    </div>
</div>

<style>
    .maximized {
        grid-column: span 2;
        grid-row: span 2;
    }
</style>