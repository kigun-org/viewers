<script lang="ts">
    import '@kitware/vtk.js/Rendering/OpenGL/Profiles/Geometry';

    import vtkActor           from '@kitware/vtk.js/Rendering/Core/Actor';
    import vtkMapper          from '@kitware/vtk.js/Rendering/Core/Mapper';
    import vtkGenericRenderWindow from '@kitware/vtk.js/Rendering/Misc/GenericRenderWindow';

    import {createTrackballNoHotkeysStyle} from "./interactorStyles.js";

    import {onMount} from "svelte";

    let { models = $bindable(), screenshotCallback = null } = $props()

    let containerElement

    let renderer
    let renderWindow

    $effect(() => {
        if (models.length > 0 && renderWindow) {
            renderWindow.render()
        }
    })

    /* If model values change, update render properties */
    $effect(() => {
        for (const model of models) {
            if (model.actor !== undefined) {
                if (model.params.visible) {
                    model.actor.getProperty().setOpacity(model.params.opacity)
                } else {
                    model.actor.getProperty().setOpacity(0)
                }

                if (model.params.showTexture) {
                    model.actor.getMapper().setScalarVisibility(true)
                } else {
                    model.actor.getMapper().setScalarVisibility(false)
                }
            }
        }

        if (renderWindow) {
            renderWindow.render()
        }
    })

    function createModel(model) {
        const outputData = model.source.getOutputData()

        const mapper = vtkMapper.newInstance({ scalarVisibility: false });
        const actor = vtkActor.newInstance();

        // define default (backup) colors

        actor.getProperty().setColor(model.params.color);
        actor.getProperty().setOpacity(model.params.opacity);

        actor.setMapper(mapper);
        mapper.setInputData(outputData);

        if (outputData.getPointData().getScalars()) {
            model.params.hasTexture = true
            model.params.showTexture = true
            mapper.setScalarVisibility(true)
        } else {
            model.params.hasTexture = false
            model.params.showTexture = false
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

<div bind:this={containerElement} style="min-height: 200px; aspect-ratio: 4 / 3"></div>
