import {trackDownload, type DownloadProgress} from '../download';

// The shell demo uses small raster previews. A volume image contains four
// equal tiles in 3D, axial, coronal, sagittal order.
export interface PreviewResource {
    type: 'VOLUME' | 'MODEL' | 'MODEL_GLTF' | 'IMAGE_TILED';
    url: string;
    name: string;
    annotation?: string;
}

export interface LoadedPreview extends PreviewResource {
    image: HTMLImageElement;
}

export async function loadPreview(
    resource: PreviewResource, signal: AbortSignal, report: (progress: DownloadProgress) => void,
): Promise<LoadedPreview> {
    const response = await fetch(resource.url, {signal});
    if (!response.ok || !response.body) throw new Error(`Could not download ${resource.name} (HTTP ${response.status}).`);
    const stream = response.body.pipeThrough(trackDownload(response.headers, report));
    const blob = await new Response(stream, { headers: {'Content-Type': response.headers.get('content-type') || 'application/octet-stream'} }).blob();
    signal.throwIfAborted();
    const url = URL.createObjectURL(blob);
    try {
        const image = new Image();
        image.src = url;
        await image.decode();
        signal.throwIfAborted();
        return {...resource, image};
    } finally {
        URL.revokeObjectURL(url);
    }
}
