/** @param {HTMLElement} viewer */
export async function saveScreenshot(viewer) {
    const panes = viewer.shadowRoot?.querySelector('.panes');
    if (!panes) return;
    const bounds = panes.getBoundingClientRect();
    const output = document.createElement('canvas');
    output.width = Math.ceil(bounds.width);
    output.height = Math.ceil(bounds.height);
    const context = output.getContext('2d');
    if (!context) return;

    context.translate(-bounds.x, -bounds.y);
    for (const preview of panes.querySelectorAll('.preview')) {
        const rect = preview.getBoundingClientRect();
        if (!rect.width || !rect.height) continue;

        context.save();
        context.beginPath();
        context.rect(rect.x, rect.y, rect.width, rect.height);
        context.clip();
        context.fillStyle = getComputedStyle(preview).backgroundColor;
        context.fillRect(rect.x, rect.y, rect.width, rect.height);

        for (const canvas of preview.querySelectorAll('canvas')) {
            const box = canvas.getBoundingClientRect();
            const scale = Math.min(box.width / canvas.width, box.height / canvas.height);
            const width = canvas.width * scale;
            const height = canvas.height * scale;
            context.drawImage(canvas, box.x + (box.width - width) / 2, box.y + (box.height - height) / 2, width, height);
        }
        context.restore();
    }

    const png = await new Promise(resolve => output.toBlob(resolve, 'image/png'));
    if (!png) return;
    const url = URL.createObjectURL(png);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${viewer.id}-screenshot.png`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}
