<script lang="ts">
    import {onMount} from "svelte";
    import * as cornerstone from '@cornerstonejs/core';
    import {ViewportType} from '@cornerstonejs/core/enums';
    import {cornerstoneNiftiImageLoader, createNiftiImageIdsAndCacheMetadata} from "@cornerstonejs/nifti-volume-loader";

    import {
        CONSTANTS,
        cornerstoneStreamingImageVolumeLoader,
        Enums,
        setVolumesForViewports,
        volumeLoader
    } from "@cornerstonejs/core";

    // import {LengthTool, StackScrollTool, PanTool, ZoomTool, WindowLevelRegionTool} from '@cornerstonejs/tools';
    // import {MouseBindings, KeyboardBindings} from "@cornerstonejs/tools/enums";

    let element1
    let element2
    let element3
    let element4

    const renderingEngineId = 'myRenderingEngine';

    const viewportId1 = 'CT_AXIAL';
    const viewportId2 = 'CT_SAGITTAL';
    const viewportId3 = 'CT_CORONAL';
    const viewportId4 = 'CT_VOLUME';

    let renderingEngine

    export function prevSlice() {
        const viewport = renderingEngine.getViewport(viewportId1)
        viewport.scroll(-10)
        viewport.render()

        renderingEngine.getViewport(viewportId2).scroll(-10)
        renderingEngine.getViewport(viewportId2).render()
    }
    export function nextSlice() {
        const viewport = renderingEngine.getViewport(viewportId1)
        viewport.scroll(10)
        viewport.render()

        renderingEngine.getViewport(viewportId2).scroll(10)
        renderingEngine.getViewport(viewportId2).render()
    }

    cornerstone.registerImageLoader('nifti', cornerstoneNiftiImageLoader)
    // cornerstone.setPreferSizeOverAccuracy(true)
    // cornerstone.init({isMobile: true, rendering: { preferSizeOverAccuracy: true, useNorm16Texture: true }})
    cornerstone.init({rendering: {preferSizeOverAccuracy: true}})
    console.log(cornerstone.getConfiguration())

    onMount(async () => {
        const imageIds = await createNiftiImageIdsAndCacheMetadata({url: '/examples/sample.nii'})

        renderingEngine = new cornerstone.RenderingEngine(renderingEngineId)

        const viewportInput = [
            {
                viewportId: viewportId1,
                element: element1,
                type: ViewportType.ORTHOGRAPHIC,
                defaultOptions: {
                    orientation: Enums.OrientationAxis.AXIAL,
                },
            },
            {
                viewportId: viewportId2,
                element: element2,
                type: ViewportType.ORTHOGRAPHIC,
                defaultOptions: {
                    orientation: Enums.OrientationAxis.SAGITTAL,
                },
            },
            {
                viewportId: viewportId3,
                type: ViewportType.ORTHOGRAPHIC,
                element: element3,
                defaultOptions: {
                    orientation: Enums.OrientationAxis.CORONAL,
                },
            },
            {
                viewportId: viewportId4,
                type: ViewportType.VOLUME_3D,
                element: element4,
                defaultOptions: {
                    orientation: Enums.OrientationAxis.CORONAL,
                },
            }
        ];
        renderingEngine.setViewports(viewportInput);
        // renderingEngine.enableElement(viewportInput);

        // Get the stack viewport that was created
        // const viewport = <IVolumeViewport>(
        //     renderingEngine.getViewport(viewportId)
        // );

        // note we need to add the cornerstoneStreamingImageVolume: to
        // use the streaming volume loader
        const volumeId = 'cornerstoneStreamingImageVolume: myVolume';

        volumeLoader.registerVolumeLoader("cornerstoneStreamingImageVolume", cornerstoneStreamingImageVolumeLoader)

        // Define a volume in memory
        const volume = await volumeLoader.createAndCacheVolume(volumeId, { imageIds });

        // Set the volume to load
        volume.load();

        // const windowWidth = 400;
        // const windowCenter = 40;
        //
        // const lower = windowCenter - windowWidth / 2.0;
        // const upper = windowCenter + windowWidth / 2.0;
        //
        // const ctVoiRange = { lower, upper };

        function setCtTransferFunctionForVolumeActor({ volumeActor }) {
            volumeActor
                .getProperty()
                .getRGBTransferFunction(0)
                .setMappingRange(500, 3000);
        }

        renderingEngine.getViewport(viewportId1).render()

        // const viewport = renderingEngine.getViewport(viewportId3);
        // viewport.setVolumes([
        //     { volumeId, callback: setCtTransferFunctionForVolumeActor },
        // ]);
        // viewport.render();

        setVolumesForViewports(
            renderingEngine,
            [{ volumeId }],
            [viewportId1, viewportId2, viewportId3, viewportId4]
        ).then(() => {
            const viewport = renderingEngine.getViewport(viewportId4);
            viewport.setProperties({
                preset: 'CT-Bone',
            // {
            //     name: 'CT-Bone',
            //         gradientOpacity: '4 0 1 255 1',
            //     specularPower: '10',
            //     scalarOpacity: '8 -3024 0 -16.4458 0 641.385 0.715686 3071 0.705882',
            //     specular: '0.2',
            //     shade: '1',
            //     ambient: '0.1',
            //     colorTransfer:
            //     '16 -3024 0 0 0 -16.4458 0.729412 0.254902 0.301961 641.385 0.905882 0.815686 0.552941 3071 1 1 1',
            //         diffuse: '0.9',
            //     interpolation: '1',
            // },
                voiRange: {lower: 1000, upper: 3000}
            });
            viewport.render();
        })

        // Render the image
        // renderingEngine.renderViewports([viewportId1, viewportId2, viewportId3]);

        // viewport = renderingEngine.getViewport(viewportInput.viewportId);
        //
        // viewport.setStack(imageIds, 20);
        //
        // viewport.render();
        //
        // // addTool(ZoomTool);
        // // addTool(WindowLevelTool);
        // addTool(StackScrollTool);
        //
        // const toolGroupId = 'myToolGroup';
        // const toolGroup = ToolGroupManager.createToolGroup(toolGroupId);

        // Add tools to the ToolGroup
        //         toolGroup.addTool(ZoomTool.toolName);
        //         toolGroup.addTool(WindowLevelTool.toolName);
        //         toolGroup.addTool(StackScrollTool.toolName);
        //
        //         toolGroup.addViewport(viewportId, renderingEngineId);
        //
        //     // Set the windowLevel tool to be active when the mouse left button is pressed
        //         toolGroup.setToolActive(StackScrollTool.toolName, {
        //             bindings: [
        //                 {
        //                     mouseButton: MouseBindings.Primary, // Left Click
        //                 },
        //             ],
        //         });

        // toolGroup.setToolActive(ZoomTool.toolName, {
        //     bindings: [
        //         {
        //             mouseButton: MouseBindings.Secondary, // Right Click
        //         },
        //     ],
        // });
    })
</script>

<div class="container">
    <div class="element" bind:this={element1} on:contextmenu={(e) => e.preventDefault()}></div>
    <div class="element" bind:this={element2} on:contextmenu={(e) => e.preventDefault()}></div>
    <div class="element" bind:this={element3} on:contextmenu={(e) => e.preventDefault()}></div>
    <div class="element" bind:this={element4} on:contextmenu={(e) => e.preventDefault()}></div>
</div>


<style>
    .container {
        display: grid;
        grid-template-columns: repeat(2, 1fr);
        width: 100%;
        padding: 0;
    }

    .element {
        aspect-ratio: 4 / 3;
    }
</style>