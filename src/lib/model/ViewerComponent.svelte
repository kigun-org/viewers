<script lang="ts">
    import '@kitware/vtk.js/Rendering/OpenGL/Profiles/Geometry';

    import vtkActor           from '@kitware/vtk.js/Rendering/Core/Actor';
    import vtkMapper          from '@kitware/vtk.js/Rendering/Core/Mapper';
    import vtkGenericRenderWindow from '@kitware/vtk.js/Rendering/Misc/GenericRenderWindow';

    import {createTrackballNoHotkeysStyle} from "./interactorStyles.js";

    import ToolbarGlobal from "../common/ToolbarGlobal.svelte";
    import {onMount} from "svelte";

    let containerElement

    let renderer
    let renderWindow

    $: models, renderWindow && renderWindow.render()


    /** A list of resources to load; can be of type VOLUME or MODEL */
    export let models = []
    export let screenshotCallback = null

    /* Show object list if more than one model/volume is loaded */
    let objectListVisible = (models.length > 1)

    /* If model values change (most likely visibility), update actor properties */
    $: for (const model of models) {
        if (model.actor !== undefined) {
            if (model.visible) {
                model.actor.getProperty().setOpacity(model.params.opacity)
            } else {
                model.actor.getProperty().setOpacity(0.0)
            }
        }
    }


    function createModel(model_resource) {
        const mapper = vtkMapper.newInstance({ scalarVisibility: false });
        const actor = vtkActor.newInstance();

        // define default (backup) colors

        actor.getProperty().setColor(model_resource.params.color);
        actor.getProperty().setOpacity(model_resource.params.opacity);

        actor.setMapper(mapper);
        mapper.setInputData(model_resource.source.getOutputData());

        if (model_resource.source.getOutputData().getPointData().getScalars()) {
            mapper.setScalarVisibility(true)
        } else {
            actor.getProperty().setOpacity(0.7)
        }

        return actor
    }

    async function createBlob(imageData) {
        const image = Object.assign(new Image(), {src: imageData});
        await new Promise(resolve => image.addEventListener('load', () => resolve()));

        const canvas = Object.assign(document.createElement('canvas'), {
            width: image.width,
            height: image.height
        })
        const context = canvas.getContext('2d');
        context.imageSmoothingEnabled = false;
        context.drawImage(image, 0, 0);

        return await new Promise(resolve => canvas.toBlob((blob) => resolve(blob)))
    }

    export function saveScreenshot() {
        if (screenshotCallback !== null) {
            renderWindow.captureImages()[0].then((image) => {
                return createBlob(image)
            }).then((blob) => {
                screenshotCallback(blob)
            })
        }
    }

    export function resetCamera() {
        if (renderer && renderWindow) {
            renderer.resetCamera()
            renderer.getActiveCamera().zoom(1.5)

            renderWindow.render()
        }
    }

    onMount(() => {
        const genericRenderWindow = vtkGenericRenderWindow.newInstance();
        genericRenderWindow.setContainer(containerElement)
        genericRenderWindow.resize()

        renderer = genericRenderWindow.getRenderer();
        renderWindow = genericRenderWindow.getRenderWindow();

        const iStyle = createTrackballNoHotkeysStyle()
        renderWindow.getInteractor().setInteractorStyle(iStyle)

        renderer.setBackground([0.9, 0.9, 0.9]);
        const camera = renderer.getActiveCamera()
        camera.setParallelProjection(true)

        for (const model of models) {
            model.actor = createModel(model)
            renderer.addActor(model.actor)
        }

        resetCamera()
    })
</script>

<div style="position: relative">
    <div bind:this={containerElement} style="min-height: 200px; aspect-ratio: 4 / 3"></div>
<!--    <ToolbarGlobal bind:models={models} {objectListVisible}-->
<!--                   on:resetCamera={resetCamera}-->
<!--                   on:screenshot={saveScreenshot}-->
<!--                   showScreenshotButton={screenshotCallback !== null}-->
<!--                   showWindowLevelButton={false}-->
<!--                   toolbarBackground={true}/>-->
</div>

<style>
</style>