<script lang="ts">
    import {getDocument, GlobalWorkerOptions} from 'pdfjs-dist';
    import type {PDFDocumentProxy} from 'pdfjs-dist';
    import pdfjsWorker from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
    import {renderPage} from "./pdfUtils.js";
    import {onMount} from "svelte";
    import PDFPages from "./PDFPages.svelte";
    import '../../tailwind.css';

    let { file, upload } : {
        file: File,
        upload?: (fileList: File[], progressCallback: any) => Promise<void>
    } = $props()

    let metadata: Promise<any>|undefined = $state()
    let firstPage: Promise<Blob>|undefined = $state()
    let pageCount: number = $state(0)

    let selectPages = $state(false)

    async function uploadFirstPage() {
        if (upload) {
            upload([new File([await <Promise<Blob>>firstPage], `image.png`)], progressCallback)
        }
    }

    function uploadOriginalPDF() {
        if (upload) {
            upload([file], progressCallback)
        }
    }

    function progressCallback(e: ProgressEvent) {
        console.log("progress callback", e)
    }

    onMount(() => {
        GlobalWorkerOptions.workerSrc = pdfjsWorker

        firstPage = file.arrayBuffer()
            .then((arrayBuffer: ArrayBuffer) => getDocument(arrayBuffer).promise)
            .then(async (pdf: PDFDocumentProxy) => {
                metadata = pdf.getMetadata()
                pageCount = pdf.numPages
                return renderPage(pdf, 1)
            })
    })
</script>

<div class="viewers">
    <div class="k-p-2">
        {#if selectPages}
            <PDFPages {file} {upload} />
        {:else}
            <div class="k-flex k-flex-col k-items-center justify-content-center k-gap-10 md:k-flex-row md:k-aspect-video md:k-gap-16 k-p-2 k-mb-5">
                {#if firstPage}
                    {#await firstPage}
                        <div class="k-flex k-items-center k-justify-center k-h-96 k-bg-base-300" style="aspect-ratio: 1 / 1.414">
                            <div class="k-loading k-loading-spinner k-loading-lg"></div>
                        </div>
                    {:then imageBlob}
                        <div class="k-bg-base-300 k-shadow-xl">
                            <img src={URL.createObjectURL(imageBlob)} alt="Thumbnail" class="k-max-h-96 k-max-w-full md:k-max-w-96" />
                        </div>
                    {:catch message}
                        Error {message}
                    {/await}

                    {#if metadata}
                    <div class="k-w-full md:k-w-auto">
                        <div class="k-mb-8">
                            <h1 class="k-text-lg k-mb-4">
                                {#await metadata}
                                    PDF Document
                                {:then metadata}
                                    {metadata.info.Title}
                                {/await}
                            </h1>

                            <p>Pages: {pageCount}</p>
                            <p>File size: {new Intl.NumberFormat().format(file.size)} bytes</p>
                        </div>
                        <div class="k-flex k-flex-col k-flex-wrap k-gap-2 md:k-flex-row">
                            {#if pageCount > 1}
                                <button class="k-btn k-btn-primary" onclick={() => selectPages = true}>Upload pages</button>
                            {/if}
                            {#if upload}
                                {#if pageCount > 0}
                                    <button class="k-btn" class:k-btn-primary={pageCount === 1} onclick={uploadFirstPage}>Upload first page</button>
                                {/if}
                                <button class="k-btn" onclick={uploadOriginalPDF}>Upload original PDF</button>
                            {/if}
                        </div>
                    </div>
                    {/if}
                {/if}
            </div>
        {/if}
    </div>
</div>