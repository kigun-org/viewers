import type {Viewer} from 'openseadragon';

const metricUnits = [
    [1e9, 'km'],
    [1e6, 'm'],
    [1000, 'mm'],
    [1, 'μm'],
] as const;

// Metric graduations adapted from Antoine Vandecreme's public-domain NIST OpenSeadragonScalebar.
export function measureMetricScalebar(micronsPerScreenPixel: number) {
    const minimumMicrons = 150 * micronsPerScreenPixel;
    const decade = 10 ** Math.floor(Math.log10(minimumMicrons));
    const step = [1, 2, 2.5, 5].find(value => value * decade >= minimumMicrons) ?? 10;
    const microns = step * decade;
    const [micronsPerUnit, unit] = metricUnits.find(([size]) => microns >= size) ?? [0.001, 'nm'];
    const value = Number((microns / micronsPerUnit).toPrecision(3));
    return {width: microns / micronsPerScreenPixel, label: `${value} ${unit}`};
}

export function attachMetricScalebar(viewer: Viewer, mpp: number) {
    const bar = document.createElement('div');
    bar.className = 'metric-scalebar';
    bar.hidden = true;
    viewer.container.append(bar);

    function refresh() {
        const image = viewer.world.getItemAt(0);
        if (!image) {
            bar.hidden = true;
            return;
        }

        const viewport = viewer.viewport;
        const imageZoom = image.viewportToImageZoom(viewport.getZoom(true));
        const {width, label} = measureMetricScalebar(mpp / imageZoom);
        if (!Number.isFinite(width) || width <= 0) {
            bar.hidden = true;
            return;
        }

        const corner = viewport.pixelFromPoint(image.getBounds(true).getBottomLeft(), true);
        if (bar.textContent !== label) bar.textContent = label;
        bar.style.width = `${width}px`;
        bar.style.left = `${Math.max(0, corner.x) + 5}px`;
        bar.style.bottom = `${Math.max(0, viewport.getContainerSize().y - corner.y) + 5}px`;
        bar.hidden = false;
    }

    const events = ['open', 'update-viewport', 'close'] as const;
    for (const event of events) viewer.addHandler(event, refresh);
    refresh();

    return () => {
        for (const event of events) viewer.removeHandler(event, refresh);
        bar.remove();
    };
}
