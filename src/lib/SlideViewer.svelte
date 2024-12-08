<script lang="ts">
    import "./tailwind.css";

    import Toolbar from "./common/Toolbar.svelte";
    import SlideViewer from "./slide/SlideViewer.svelte";

    let { url } : { url: string } = $props()

    const resources: Resource[] = $state([
        {
            type: 'WHOLE_SLIDE',
            url: url,
            mpp: 0.22044397416396622
        }
    ])

    let saveCallback = (blob: Blob) => {
        const urlCreator = window.URL || window.webkitURL
        const dataURL = urlCreator.createObjectURL(blob)

        const image = new Image()
        image.onload = () => {
            const thumbs = document.getElementById('thumbs')
            thumbs.appendChild(image)
        }
        image.src = dataURL
    }
</script>

<div class="viewer-container">
    <SlideViewer {resources} {saveCallback} />
    <Toolbar/>
</div>

<style>
    .viewer-container {
        position: relative;
        aspect-ratio: 4 / 3;
        background-color: paleturquoise;
    }
</style>