export interface DownloadProgress {
    loaded: number;
    total?: number;
    complete: boolean;
}

export interface ResourceDownload {
    url: string;
    name?: string;
    progress?: DownloadProgress;
}

export function trackDownload(headers: Headers, report: (value: DownloadProgress) => void) {
    const length = Number(headers.get('content-length'));
    const encoding = headers.get('content-encoding');
    // Fetch delivers decoded bytes. A compressed Content-Length measures a different stream.
    const total = (!encoding || encoding === 'identity') && Number.isSafeInteger(length) && length > 0 ? length : undefined;
    let loaded = 0;
    return new TransformStream<Uint8Array, Uint8Array>({
        start() { report({loaded, total, complete: false}); },
        transform(chunk, controller) {
            loaded += chunk.byteLength;
            report({loaded, total: total && loaded <= total ? total : undefined, complete: false});
            controller.enqueue(chunk);
        },
        flush() { report({loaded, total: loaded, complete: true}); },
    });
}
