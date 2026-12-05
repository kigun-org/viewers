<script lang="ts">
    import {onMount} from 'svelte'

    import '@kitware/vtk.js/Rendering/OpenGL/Profiles/Geometry';
    import '@kitware/vtk.js/Rendering/OpenGL/Profiles/Volume';

    import vtkActor from '@kitware/vtk.js/Rendering/Core/Actor';
    import vtkMapper from '@kitware/vtk.js/Rendering/Core/Mapper';
    import vtkGenericRenderWindow from '@kitware/vtk.js/Rendering/Misc/GenericRenderWindow';

    import vtkColorTransferFunction from "@kitware/vtk.js/Rendering/Core/ColorTransferFunction";
    import vtkPiecewiseFunction from "@kitware/vtk.js/Common/DataModel/PiecewiseFunction";
    import vtkVolumeMapper from "@kitware/vtk.js/Rendering/Core/VolumeMapper";
    import vtkVolume from "@kitware/vtk.js/Rendering/Core/Volume";
    import vtkPlane from "@kitware/vtk.js/Common/DataModel/Plane";

    import {viewBackground} from './colors'
    import {colorChannelMax} from './renderProfile'
    import {createTrackballNoHotkeysStyle} from "./interactorStyles.js";
    import {observeRenderWindow} from "./observeRenderWindow"
    import vtkBox from "@kitware/vtk.js/Common/DataModel/Box.js";
    import vtkMath from "@kitware/vtk.js/Common/Core/Math.js";

    import type {DisplayModel, DisplayVolume, Clip} from './types'
    import type {Vector3} from '@kitware/vtk.js/types'
    import type vtkRenderer from '@kitware/vtk.js/Rendering/Core/Renderer'
    import type vtkRenderWindow from '@kitware/vtk.js/Rendering/Core/RenderWindow'

    let {
        onerror,
        models = $bindable(),
        volume = $bindable()
    }: {
        onerror: (cause: unknown) => void
        models: DisplayModel[]
        volume?: DisplayVolume
    } = $props()

    let containerElement: HTMLDivElement
    let clipPlane: vtkPlane | undefined
    let clipPlaneNormal: Vector3 | undefined
    let clipPlaneStart: Vector3 | undefined
    let renderer: vtkRenderer | undefined
    let genericRenderWindow: vtkGenericRenderWindow | undefined
    let renderWindow = $state.raw<vtkRenderWindow>()
    const modelActors = new Map<DisplayModel, vtkActor>()
    let volumeActor: vtkVolume | undefined

    $effect(() => {
        if (!renderWindow) return
        for (const model of models) {
            const actor = modelActors.get(model)
            if (!actor) continue
            actor.setVisibility(model.visible)
            actor.getProperty().setOpacity(model.params.opacity)
            actor.getMapper()?.setScalarVisibility(model.showTexture)
        }
        if (volume && volumeActor) {
            volumeActor.setVisibility(volume.visible)
            updateClip(volume.clip)
        }
        renderWindow.render()
    })

    function createModel(model_resource: DisplayModel) {
        const mapper = vtkMapper.newInstance({scalarVisibility: false})
        const actor = vtkActor.newInstance()

        actor.getProperty().setColor(...model_resource.params.color)
        actor.getProperty().setOpacity(model_resource.params.opacity)

        actor.setMapper(mapper)
        mapper.setInputData(model_resource.source)

        mapper.setScalarVisibility(model_resource.showTexture)

        return actor
    }

    /*
     * Adapted from vtkVolumeMapper::SpacingAdjustedSampleDistance
     * https://github.com/Kitware/VTK/blob/master/Rendering/Volume/vtkVolumeMapper.cxx
     */
    function calculateSampleDistance(inputSpacing: number[], inputExtent: number[]) {
        // compute 1/2 the average spacing
        let dist = (inputSpacing[0] + inputSpacing[1] + inputSpacing[2]) / 6.0;
        const avgNumVoxels = Math.pow((inputExtent[1] - inputExtent[0])
            * (inputExtent[3] - inputExtent[2])
            * (inputExtent[5] - inputExtent[4]),
            0.333)

        if (avgNumVoxels < 100) {
            dist *= 0.01 + (1 - 0.01) * avgNumVoxels / 100;
        }

        return dist * 4
    }

    function createVolume(volume_resource: DisplayVolume) {
        const mapper = vtkVolumeMapper.newInstance()
        const actor = vtkVolume.newInstance()

        // const sourceData = volume_resource.getOutputData(0)
        // const dataArray =
        //     sourceData.getPointData().getScalars() || sourceData.getPointData().getArrays()[0];
        // const dataRange = dataArray.getRange()

        const lookupTable = vtkColorTransferFunction.newInstance()
        Array.from(volume_resource.params.color_transfer).forEach((e) => {
            lookupTable.addRGBPoint(e[0], e[1], e[2], e[3])
        })

        // Direct RGB uses this input range even when there is no color lookup table.
        if (volume_resource.params.rgb && !volume_resource.params.color_transfer.length) {
            lookupTable.setMappingRange(0, colorChannelMax(volume_resource.source.getPointData().getScalars().getData()))
        }

        const piecewiseFunction = vtkPiecewiseFunction.newInstance()
        Array.from(volume_resource.params.piecewise).forEach((e) => {
            piecewiseFunction.addPoint(e[0], e[1])
        })

        actor.setMapper(mapper)
        // mapper.setInputConnection(volume_resource.source.getOutputPort(0))
        mapper.setInputData(volume_resource.source)

        mapper.setMaximumSamplesPerRay(2000)
        if (volume_resource.params.sample_distance) {
            mapper.setSampleDistance(volume_resource.params.sample_distance)
        } else {
            mapper.setSampleDistance(
                calculateSampleDistance(volume_resource.source.getSpacing(), volume_resource.source.getExtent())
            )
        }

        actor.getProperty().setRGBTransferFunction(0, lookupTable)
        actor.getProperty().setScalarOpacity(0, piecewiseFunction)
        actor.getProperty().setInterpolationTypeToLinear()

        actor.getProperty().setIndependentComponents(!volume_resource.params.rgb)

        // - Use shading based on gradient
        // actor.getProperty().setUseGradientOpacity(0, true)
        // - generic good default
        // actor.getProperty().setGradientOpacityMinimumValue(0, 2)
        // actor.getProperty().setGradientOpacityMinimumOpacity(0, 0.0)
        // actor.getProperty().setGradientOpacityMaximumValue(0, (4000 - 500) * 0.05)
        // actor.getProperty().setGradientOpacityMaximumValue(0, 200)
        // actor.getProperty().setGradientOpacityMaximumOpacity(0, 1.0)

        actor.getProperty().setShade(volume_resource.params.shading)
        if (volume_resource.params.ambient !== undefined) actor.getProperty().setAmbient(volume_resource.params.ambient)
        if (volume_resource.params.diffuse !== undefined) actor.getProperty().setDiffuse(volume_resource.params.diffuse)
        if (volume_resource.params.specular !== undefined) actor.getProperty().setSpecular(volume_resource.params.specular)
        if (volume_resource.params.specular_power !== undefined) actor.getProperty().setSpecularPower(volume_resource.params.specular_power)

        return actor
    }

    export function resetCamera() {
        if (renderer && renderWindow) {
            const camera = renderer.getActiveCamera()
            camera.setPosition(0, -1, 0)
            camera.setFocalPoint(0, 0, 0)
            camera.setViewUp([0, 1, 0])

            renderer.updateLightsGeometryToFollowCamera()
            renderer.resetCamera()
            renderer.getActiveCamera().zoom(1.25)

            renderWindow.render()
        }
    }

    export function updateShift(newValue: number) {
        if (!volume || !volumeActor || !renderWindow) return
        const piecewiseFunction = vtkPiecewiseFunction.newInstance()
        Array.from(volume.params.piecewise).forEach((e) => {
            piecewiseFunction.addPoint(e[0] + newValue, e[1])
        })
        volumeActor.getProperty().setScalarOpacity(0, piecewiseFunction)

        renderWindow.render()
    }

    function updateClip(clip: Clip) {
        const mapper = volumeActor?.getMapper()
        if (!mapper) return
        if (!clipPlaneNormal) {
            // running for the first time, initialize the update clip plane
            updateClipPlane()
        }

        if (!clipPlaneNormal || !clipPlaneStart || !clipPlane) return
        if (clip.enabled) {
            const normal: Vector3 = [...clipPlaneNormal]
            vtkMath.multiplyScalar(normal, clip.position)

            const newPlaneOrigin: Vector3 = [0, 0, 0]
            vtkMath.add(clipPlaneStart, normal, newPlaneOrigin)
            clipPlane.setOrigin(newPlaneOrigin)

            if (mapper.getNumberOfClippingPlanes() === 0) {
                mapper.addClippingPlane(clipPlane)
            }
        } else {
            mapper.removeAllClippingPlanes()
        }
    }

    export function updateClipPlane() {
        if (!volume || !renderer || !volumeActor) return
        if (!clipPlane) {
            clipPlane = vtkPlane.newInstance()
        }

        // Clip plane normal is in the opposite direction of the camera normal (clip volume towards camera)
        clipPlaneNormal = renderer.getActiveCamera().getViewPlaneNormal()
        vtkMath.multiplyScalar(clipPlaneNormal, -1)
        clipPlane.setNormal(clipPlaneNormal)

        // calculate intersection of normal to camera going through center of volume with volume bounding box
        const bounds = volumeActor.getMapper()?.getBounds()
        if (!bounds) return
        const box = vtkBox.newInstance()
        box.addBounds(bounds)

        const normalExtended: Vector3 = [...clipPlaneNormal]
        vtkMath.multiplyScalar(normalExtended, 1000)

        const volumeCenter = volume.source.getCenter()

        const start: Vector3 = [0, 0, 0]
        vtkMath.subtract(volumeCenter, normalExtended, start)

        const end: Vector3 = [0, 0, 0]
        vtkMath.add(volumeCenter, normalExtended, end)

        const boxIntersection = box.intersectWithLine(start, end)

        if (!boxIntersection) return
        clipPlaneStart = boxIntersection.x1
        const clipPlaneEnd = boxIntersection.x2

        // farthest intersection point from camera: end
        volume.clip.position = Math.sqrt(vtkMath.distance2BetweenPoints(clipPlaneStart, volumeCenter))

        // closest intersection point to camera: start
        volume.clip.max = Math.sqrt(vtkMath.distance2BetweenPoints(clipPlaneStart, clipPlaneEnd))
    }

    export function saveScreenshot() {
        genericRenderWindow?.resize()
        return renderWindow?.captureImages()[0]
    }

    onMount(() => {
        const grw = vtkGenericRenderWindow.newInstance({listenWindowResize: false})
        genericRenderWindow = grw
        let stopResize: (() => void) | undefined
        const dispose = () => {
            renderWindow = undefined
            renderer = undefined
            genericRenderWindow = undefined
            stopResize?.()
            for (const actor of modelActors.values()) {
                actor.getMapper()?.delete()
                actor.delete()
            }
            modelActors.clear()
            volumeActor?.getMapper()?.delete()
            volumeActor?.delete()
            clipPlane?.delete()
            const interactor = grw.getInteractor()
            grw.delete()
            interactor.delete()
        }
        try {
            grw.setContainer(containerElement)
            const view = grw.getApiSpecificRenderWindow()
            const context = 'get3DContext' in view ? view.get3DContext() : null
            if ('get3DContext' in view && !context) throw new Error('WebGL is unavailable.')
            stopResize = observeRenderWindow(grw, containerElement)

            renderer = grw.getRenderer();
            renderWindow = grw.getRenderWindow();

            const iStyle = createTrackballNoHotkeysStyle()
            grw.getInteractor().setInteractorStyle(iStyle)

            renderer.setBackground(...viewBackground);
            const camera = renderer.getActiveCamera()
            camera.setParallelProjection(true)

            for (const model of models) {
                const actor = createModel(model)
                modelActors.set(model, actor)
                renderer.addActor(actor)
            }

            if (volume !== undefined) {
                volumeActor = createVolume(volume)
                const type = volume.source.getPointData().getScalars().getDataType()
                // Firefox can upload norm16 textures but sample them incorrectly with LINEAR.
                if ((type === 'Int16Array' || type === 'Uint16Array') &&
                    /Firefox\//.test(navigator.userAgent) && !/Android|Mobile/.test(navigator.userAgent) &&
                    context?.getExtension('EXT_texture_norm16')) {
                    volumeActor.getProperty().setInterpolationTypeToNearest()
                }
                renderer.addVolume(volumeActor)
            }

            resetCamera()
            if (volume) updateClipPlane()
        } catch (cause) {
            dispose()
            onerror(cause)
            return
        }
        return dispose
    })
</script>

<div bind:this={containerElement} class="volume-renderer"></div>

<style>
    .volume-renderer {
        height: 100%;
    }
</style>
