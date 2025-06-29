import type {PDFDocumentProxy, PDFPageProxy} from 'pdfjs-dist';

let scale: number|undefined = undefined

const renderPage = function (pdf: PDFDocumentProxy, i: number) {
    let canvas: OffscreenCanvas

    return pdf.getPage(i).then((page: PDFPageProxy) => {
        if (!scale) {
            const desiredHeight = 2048
            const originalViewport = page.getViewport({ scale: 1 })
            scale = desiredHeight / originalViewport.height
        }
        const viewport = page.getViewport({ scale: scale })

        canvas = new OffscreenCanvas(viewport.width, viewport.height)
        const ctx = canvas.getContext('2d')

        const renderContext = {
            canvasContext: ctx,
            viewport: viewport
        }

        return page.render(renderContext).promise
    }).then(() => {
        return canvas.convertToBlob({ type: 'image/png' })
    })
}

export { renderPage }