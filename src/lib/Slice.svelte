<script>
    import '@kitware/vtk.js/favicon';

    // Load the rendering pieces we want to use (for both WebGL and WebGPU)
    import '@kitware/vtk.js/Rendering/Profiles/Volume';

    import Constants from '@kitware/vtk.js/Rendering/Core/ImageMapper/Constants';
    import vtkFullScreenRenderWindow from '@kitware/vtk.js/Rendering/Misc/FullScreenRenderWindow';
    import vtkRTAnalyticSource from '@kitware/vtk.js/Filters/Sources/RTAnalyticSource';
    import vtkImageMapper from '@kitware/vtk.js/Rendering/Core/ImageMapper';
    import vtkImageSlice from '@kitware/vtk.js/Rendering/Core/ImageSlice';
    import vtkInteractorStyleImage from '@kitware/vtk.js/Interaction/Style/InteractorStyleImage';
    import vtkColorTransferFunction from '@kitware/vtk.js/Rendering/Core/ColorTransferFunction';
    import vtkPiecewiseFunction from '@kitware/vtk.js/Common/DataModel/PiecewiseFunction';
    import LoaderURL from "$lib/volume/LoaderURL.svelte";
    import vtkDataArray from "@kitware/vtk.js/Common/Core/DataArray.js";

    let {
        resources
    } = $props()

    const mediaURL = ''

    function resourcesLoaded(models, volume) {
        const { SlicingMode } = Constants;

        // ----------------------------------------------------------------------------
        // Standard rendering code setup
        // ----------------------------------------------------------------------------

        const fullScreenRenderer = vtkFullScreenRenderWindow.newInstance();
        const renderer = fullScreenRenderer.getRenderer();
        const renderWindow = fullScreenRenderer.getRenderWindow();

        // ----------------------------------------------------------------------------
        // Example code
        // ----------------------------------------------------------------------------

        const rgb_array = volume.source.getPointData().getArray(0)
        volume.source.getPointData().setScalars(rgb_array)

        console.log(volume.source)
        console.log(volume.source.getPointData().getScalars())
        // console.log(volume.source.getPointData().setOutputScalarType(vtkDataArray.VtkDataTypes.UNSIGNED_CHAR))
        // volume.source.allocateScalars(vtkDataArray.VtkDataTypes.UNSIGNED_CHAR, 3)

        const actor = vtkImageSlice.newInstance();
        const mapper = vtkImageMapper.newInstance()
        mapper.setInputData(volume.source)
        console.log(actor.getProperty().getIndependentComponents())
        // actor.getProperty().setIndependentComponents(true)
        actor.setMapper(mapper)
        renderer.addActor(actor)

        /*
        // const rtSource = vtkRTAnalyticSource.newInstance();
        // rtSource.setWholeExtent(0, 200, 0, 200, 0, 200);
        // rtSource.setCenter(100, 100, 100);
        // rtSource.setStandardDeviation(0.3);

        const rtSource = volume.source

        const mapper = vtkImageMapper.newInstance();
        mapper.setInputData(rtSource);
        mapper.setSliceAtFocalPoint(true);
        mapper.setSlicingMode(SlicingMode.Z);
        // mapper.setZSlice(5);

        const actor = vtkImageSlice.newInstance();

        actor.setMapper(imageMapper);

        // // create color and opacity transfer functions
        const ctfun1 = vtkColorTransferFunction.newInstance();
        ctfun1.addRGBPoint(0, 0, 0, 0);
        ctfun1.addRGBPoint(255, 1, 0, 0);
        const ofun1 = vtkPiecewiseFunction.newInstance();
        ofun1.addPoint(0.0, 0.0);
        ofun1.addPoint(250.0, 1.0);
        actor.getProperty().setRGBTransferFunction(0, ctfun1);
        actor.getProperty().setScalarOpacity(0, ofun1);
        // actor.getProperty().setScalarOpacityUnitDistance(0, 3.0);
        actor.getProperty().setComponentWeight(0, 1.0);
        // actor.getProperty().setInterpolationTypeToLinear();

        const ctfun2 = vtkColorTransferFunction.newInstance();
        ctfun2.addRGBPoint(0, 0, 0, 0);
        ctfun2.addRGBPoint(255, 0, 1, 0);
        const ofun2 = vtkPiecewiseFunction.newInstance();
        ofun2.addPoint(0.0, 0.0);
        ofun2.addPoint(250.0, 1.0);
        actor.getProperty().setRGBTransferFunction(1, ctfun2);
        actor.getProperty().setScalarOpacity(1, ofun2);
        // actor.getProperty().setScalarOpacityUnitDistance(1, 3.0);
        actor.getProperty().setComponentWeight(1, 1.0);

        const ctfun3 = vtkColorTransferFunction.newInstance();
        ctfun3.addRGBPoint(0, 0, 0, 0);
        ctfun3.addRGBPoint(255, 0, 0, 1);
        const ofun3 = vtkPiecewiseFunction.newInstance();
        ofun3.addPoint(0.0, 0.0);
        ofun3.addPoint(250.0, 1.0);
        actor.getProperty().setRGBTransferFunction(2, ctfun3);
        actor.getProperty().setScalarOpacity(2, ofun3);
        // actor.getProperty().setScalarOpacityUnitDistance(2, 3.0);
        actor.getProperty().setComponentWeight(2, 1.0);

        // for (let nc = 0; nc < 4; ++nc) {
        //     actor.getProperty().setGradientOpacityMinimumValue(nc, 5.0);
        //     actor.getProperty().setGradientOpacityMaximumValue(nc, 10.0);
        //     actor.getProperty().setGradientOpacityMinimumOpacity(nc, 0.2);
        //     actor.getProperty().setGradientOpacityMaximumOpacity(nc, 1.0);
        // }

        // actor.getProperty().setColorWindow(255);
        // actor.getProperty().setColorLevel(127);
        // Uncomment this if you want to use a fixed colorwindow/level
        // actor.getProperty().setRGBTransferFunction(rgb);
        // actor.getProperty().setPiecewiseFunction(ofun);

        console.log(actor.getProperty().getIndependentComponents())
        actor.getProperty().setIndependentComponents(false)
        //actor.getProperty().setIndependentComponents(true)

        renderer.addActor(actor);

        const iStyle = vtkInteractorStyleImage.newInstance();
        iStyle.setInteractionMode('IMAGE_SLICING');
        renderWindow.getInteractor().setInteractorStyle(iStyle);

        const camera = renderer.getActiveCamera();
        const position = camera.getFocalPoint();
        // offset along the slicing axis
        const normal = mapper.getSlicingModeNormal();
        position[0] += normal[0];
        position[1] += normal[1];
        position[2] += normal[2];
        camera.setPosition(...position);
        switch (mapper.getSlicingMode()) {
            case SlicingMode.X:
                camera.setViewUp([0, 1, 0]);
                break;
            case SlicingMode.Y:
                camera.setViewUp([1, 0, 0]);
                break;
            case SlicingMode.Z:
                camera.setViewUp([0, 1, 0]);
                break;
            default:
        }
        camera.setParallelProjection(true);
        */

        renderer.resetCamera();
        renderWindow.render();
    }
</script>

<LoaderURL {resources} {mediaURL} complete={resourcesLoaded} error={() => console.error("Error")} />

