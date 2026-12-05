<script lang="ts">
    import type { LoadedPreview } from './previewResource';

    let { resource, tile = 0, windowWidth = 255, level = 127.5 }: {
        resource: LoadedPreview;
        tile?: number;
        windowWidth?: number;
        level?: number;
    } = $props();
    let canvas: HTMLCanvasElement;
    $effect(() => {
        const image = resource.image;
        const volume = resource.type === 'VOLUME';
        const width = volume ? Math.floor(image.naturalWidth / 2) : image.naturalWidth;
        const height = volume ? Math.floor(image.naturalHeight / 2) : image.naturalHeight;
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.drawImage(image, volume ? (tile % 2) * width : 0, volume ? Math.floor(tile / 2) * height : 0,
            width, height, 0, 0, width, height);
        if (volume && tile > 0 && (windowWidth !== 255 || level !== 127.5)) {
            const pixels = ctx.getImageData(0, 0, width, height);
            const low = level - windowWidth / 2;
            for (let i = 0; i < pixels.data.length; i += 4) {
                const value = (pixels.data[i] - low) * 255 / windowWidth;
                pixels.data[i] = pixels.data[i + 1] = pixels.data[i + 2] = value;
            }
            ctx.putImageData(pixels, 0, 0);
        }
    });
</script>

<canvas bind:this={canvas} aria-label={resource.name}></canvas>
