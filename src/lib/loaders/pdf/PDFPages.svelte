<script lang="ts">
    import {getDocument, GlobalWorkerOptions} from 'pdfjs-dist';
    import type {PDFDocumentProxy} from 'pdfjs-dist';
    import pdfjsWorker from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
    import {renderPage} from "./pdfUtils.js";
    import {onMount} from "svelte";

    let { file, upload } : {
        file: File,
        upload?: (fileList: File[], progressCallback: any) => Promise<void>
    } = $props()

    let pages : { blob?: Blob, url?: string|null, selected: boolean }[] = $state([])
    let selected = $derived(pages.filter(p => p && p.selected).length)

    function uploadSelected() {
        if (upload) {
            upload(
                pages
                    .filter(p => p.selected)
                    .map((p, index) => new File([p.blob], `image_${index+1}.png`)),
                progressCallback
            )
        }
    }

    function uploadOriginalPDF() {
        if (upload) {
            upload(
                [file],
                progressCallback
            )
        }
    }

    function progressCallback(e: ProgressEvent) {
        console.log("progress callback", e)
    }

    onMount(async () => {
        GlobalWorkerOptions.workerSrc = pdfjsWorker

        file.arrayBuffer()
            .then((arrayBuffer: ArrayBuffer) => getDocument(arrayBuffer).promise)
            .then((pdf : PDFDocumentProxy) => {
                for (let i = 1; i <= Math.min(pdf.numPages, 64); i++) {
                    pages[i-1] = {
                        selected: false,
                        ... renderPage(pdf, i)
                    }
                    renderPage(pdf, i).then((blob: Blob) => {
                        pages[i-1].blob = blob
                        pages[i-1].url = URL.createObjectURL(blob)
                    })
                }
            })
    })
</script>

<div class="k-flex k-gap-1.5 k-overflow-x-scroll lg:k-flex-wrap lg:k-overflow-x-auto k-shadow k-bg-base-200 k-p-2 k-mb-2"
     style="max-height: 48rem">
    {#each pages as page, index}
        {#if page.url}
            <label class="k-relative k-shrink-0">
                <img src={page.url} alt={`Page ${index+1}`} class="k-h-60" />
                <span class="k-absolute k-top-3 k-left-3">
                    <input id={`page-${index+1}`} type="checkbox" class="k-checkbox k-checkbox-primary k-bg-base-100" bind:checked={page.selected} />
                </span>
                <span class="k-absolute k-bottom-3 k-left-3 k-badge k-badge-lg">{index + 1}</span>
            </label>
        {:else}
            <div class="k-flex k-items-center k-justify-center k-h-60 k-bg-base-300" style="aspect-ratio: 1 / 1.414">
                <div class="k-loading k-loading-spinner k-loading-lg"></div>
            </div>
        {/if}
    {/each}
</div>

<div class="k-flex k-flex-wrap k-items-center k-gap-2 k-mb-4">
    <button class="k-btn k-btn-sm" onclick={() => pages.forEach(p => p.selected = true)}>
        <svg  xmlns="http://www.w3.org/2000/svg"  width="16"  height="16"  viewBox="0 0 24 24"  fill="none"  stroke="#000000"  stroke-width="2"  stroke-linecap="round"  stroke-linejoin="round"  class="icon icon-tabler icons-tabler-outline icon-tabler-select-all"><path stroke="none" d="M0 0h24v24H0z" fill="none"/><path d="M8 8m0 1a1 1 0 0 1 1 -1h6a1 1 0 0 1 1 1v6a1 1 0 0 1 -1 1h-6a1 1 0 0 1 -1 -1z" /><path d="M12 20v.01" /><path d="M16 20v.01" /><path d="M8 20v.01" /><path d="M4 20v.01" /><path d="M4 16v.01" /><path d="M4 12v.01" /><path d="M4 8v.01" /><path d="M4 4v.01" /><path d="M8 4v.01" /><path d="M12 4v.01" /><path d="M16 4v.01" /><path d="M20 4v.01" /><path d="M20 8v.01" /><path d="M20 12v.01" /><path d="M20 16v.01" /><path d="M20 20v.01" /></svg>
        Select all
    </button>
    <button class="k-btn k-btn-sm" onclick={() => pages.forEach(p => p.selected = false)}>
        <svg  xmlns="http://www.w3.org/2000/svg"  width="16"  height="16"  viewBox="0 0 24 24"  fill="none"  stroke="#000000"  stroke-width="2"  stroke-linecap="round"  stroke-linejoin="round"  class="icon icon-tabler icons-tabler-outline icon-tabler-deselect"><path stroke="none" d="M0 0h24v24H0z" fill="none"/><path d="M12 8h3a1 1 0 0 1 1 1v3" /><path d="M16 16h-7a1 1 0 0 1 -1 -1v-7" /><path d="M12 20v.01" /><path d="M16 20v.01" /><path d="M8 20v.01" /><path d="M4 20v.01" /><path d="M4 16v.01" /><path d="M4 12v.01" /><path d="M4 8v.01" /><path d="M8 4v.01" /><path d="M12 4v.01" /><path d="M16 4v.01" /><path d="M20 4v.01" /><path d="M20 8v.01" /><path d="M20 12v.01" /><path d="M20 16v.01" /><path d="M3 3l18 18" /></svg>
        Select none
    </button>
    <div>{selected} of {pages.length} pages selected</div>
</div>

{#if upload}
    <div class="k-flex k-flex-col k-flex-wrap k-gap-2 md:k-flex-row">
        <button class="k-btn k-btn-primary" disabled={!selected} onclick={uploadSelected}>Upload selected images</button>
        <button class="k-btn" onclick={uploadOriginalPDF}>Upload original PDF</button>
    </div>
{/if}
