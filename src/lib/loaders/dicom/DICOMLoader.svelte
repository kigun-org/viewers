<script lang="ts">
    import {onMount} from 'svelte'
    import type vtkImageData from '@kitware/vtk.js/Common/DataModel/ImageData'
    import {convertItkToVtkImage} from '@kitware/vtk.js/Common/DataModel/ITKHelper'
    import {groupSlices, loadImages, parseDICOMFiles, type Patient, type Series} from './dicomUtils'
    import {convertItkToNRRD} from './nrrdUtils'
    import '../../tailwind.css'

    type Callbacks<T> = {
        loadcomplete?: (image: T) => void
        upload?: (image: T, progressCallback: (event: ProgressEvent) => void) => Promise<void>
    }
    type Props = {fileList: FileList | readonly File[]} & (
        | ({outputNRRD: true} & Callbacks<ArrayBuffer>)
        | ({outputNRRD?: false} & Callbacks<vtkImageData>)
    )
    type StatusEntry = {kind: 'running' | 'info' | 'warning' | 'error', message: string}
        | {kind: 'series', series: Series}

    let props: Props = $props()
    const lifecycle = new AbortController()
    const {signal} = lifecycle
    let statusMessages = $state<StatusEntry[]>([])
    let patients = $state.raw<Patient[]>([])
    let progress = $state<number>()
    let image = $state.raw<vtkImageData | ArrayBuffer>()

    function record(entry: StatusEntry, replaceLast = false) {
        const last = statusMessages.at(-1)
        if (replaceLast) statusMessages.pop()
        else if (last?.kind === 'running') last.kind = 'info'
        statusMessages.push(entry)
    }

    async function processImageSeries(series: Series) {
        // Replace the chooser prompt when loading a manually selected series.
        record({kind: 'series', series}, patients.length > 0)
        patients = []
        const bytes = series.files.reduce((total, file) => total + file.size, 0)
        record({kind: 'running', message: 'Loading images (' + (bytes / (1024 * 1024)).toFixed(1) + ' MB)'})
        progress = undefined
        try {
            const itkImage = await loadImages(series.files, signal)
            if (signal.aborted) return
            record({kind: 'running', message: 'Converting image'})
            const {outputNRRD, loadcomplete} = props
            if (outputNRRD) {
                for (const [tag, value] of series.displayTags) itkImage.metadata.set(tag, value)
                const buffer = await convertItkToNRRD(itkImage)
                if (signal.aborted) return
                loadcomplete?.(buffer)
                image = buffer
            } else {
                const vtkImage = convertItkToVtkImage(itkImage)
                if (!vtkImage) throw new Error('Could not convert the image to VTK.')
                loadcomplete?.(vtkImage)
                image = vtkImage
            }
            if (!signal.aborted) record({kind: 'info', message: 'Done.'})
        } catch (cause) {
            if (!signal.aborted) record({kind: 'error', message: 'Could not load image series. ' + String(cause)}, true)
        }
    }

    async function scanFiles() {
        record({kind: 'running', message: 'Loading DICOM files'})
        try {
            const {slices, missingUIDs, duplicates} = await parseDICOMFiles(props.fileList, (loaded, total) => {
                progress = total ? loaded / total : undefined
            }, signal)
            if (signal.aborted) return
            if (!slices.length && !missingUIDs) {
                record({kind: 'error', message: 'No DICOM files found.'}, true)
                return
            }
            record({kind: 'info', message: 'Found ' + (slices.length + missingUIDs + duplicates) + ' DICOM files.'}, true)
            if (duplicates) {
                record({kind: 'info', message: 'Skipped ' + duplicates + ' duplicate instance' + (duplicates === 1 ? '.' : 's.')})
            }
            if (missingUIDs) {
                const count = missingUIDs + (missingUIDs === 1 ? ' file' : ' files')
                record({kind: slices.length ? 'warning' : 'error',
                    message: 'Skipped ' + count + ' missing a Study or Series Instance UID.'})
            }
            if (!slices.length) return

            const groups = groupSlices(slices)
            const studies = [...groups[0].studies.values()]
            const series = [...studies[0].series.values()]
            if (groups.length === 1 && studies.length === 1 && series.length === 1) {
                await processImageSeries(series[0])
                return
            }
            const multiple = groups.length > 1 ? 'patients' : studies.length > 1 ? 'studies' : 'image series'
            record({kind: 'warning', message: 'Multiple ' + multiple + ' found.'})
            record({kind: 'info', message: 'Select image series to load:'})
            patients = groups
        } catch (cause) {
            if (!signal.aborted) record({kind: 'error', message: 'Could not read DICOM files. ' + String(cause)}, true)
        }
    }

    onMount(() => {
        void scanFiles()
        return () => lifecycle.abort()
    })

    let uploadStatus = $state<'idle' | 'uploading' | 'complete' | 'error'>('idle')
    let uploadMessage = $state('')
    let uploadProgress = $state(0)

    function uploadProgressCallback(event: ProgressEvent) {
        if (signal.aborted || uploadStatus !== 'uploading') return
        if (event.type === 'progress' && event.lengthComputable && event.total > 0) {
            uploadProgress = event.loaded / event.total
            const mb = (bytes: number) => (bytes / (1024 * 1024)).toFixed(1)
            uploadMessage = mb(event.loaded) + '/' + mb(event.total) + 'MB (' + (uploadProgress * 100).toFixed(0) + '%) uploaded.'
        } else if (event.type === 'error' || event.type === 'timeout' || event.type === 'abort') {
            uploadStatus = 'error'
            uploadMessage = event.type === 'timeout' ? 'File upload timed out.'
                : event.type === 'abort' ? 'Upload aborted.' : 'Error uploading file.'
        }
    }

    const uploadImage = $derived.by(() => {
        const {outputNRRD, upload} = props
        const result = image
        if (!upload || !result) return
        if (outputNRRD && result instanceof ArrayBuffer) return () => upload(result, uploadProgressCallback)
        if (!outputNRRD && !(result instanceof ArrayBuffer)) return () => upload(result, uploadProgressCallback)
    })

    async function startUpload() {
        if (!uploadImage || uploadStatus !== 'idle') return
        uploadStatus = 'uploading'
        uploadMessage = 'Starting upload...'
        try {
            await uploadImage()
            if (signal.aborted || uploadStatus !== 'uploading') return
            uploadProgress = 1
            uploadMessage = 'Upload complete.'
            uploadStatus = 'complete'
        } catch {
            if (signal.aborted || uploadStatus !== 'uploading') return
            uploadStatus = 'error'
            uploadMessage = 'Error uploading file.'
        }
    }
</script>

{#snippet seriesDetails(series: Series)}
    <div>ID: {series.image.seriesInstanceID}</div>
    {#if series.image.seriesDescription}<div>Description: {series.image.seriesDescription}</div>{/if}
    {#if series.image.frames > 1}
        <div>Instance: {series.image.sopInstanceUID || series.image.file.name}</div>
        <small>{series.image.frames} frames in one file</small>
    {:else}
        <small>{series.files.length} {series.files.length === 1 ? 'image' : 'images'}</small>
    {/if}
{/snippet}

<div class="viewers">
    <div class="k-p-2">
        <ul>
            {#each statusMessages as s, index}
                <li class="k-mb-1">
                {#if s.kind === 'running'}
                    <div class="k-flex k-flex-wrap k-items-center k-gap-2">
                        {s.message}

                        {#if index === statusMessages.length - 1}
                            {#if progress === undefined}
                                <span class="k-loading k-loading-dots k-loading-xs"></span>
                            {:else}
                                <progress class="k-progress k-max-w-32" value={progress}></progress>
                            {/if}
                        {/if}
                    </div>
                {:else if s.kind === 'info'}
                    <div>
                        {s.message}
                    </div>
                {:else if s.kind === 'series'}
                    <div class="k-mb-1">
                        <div>DICOM series information</div>

                        <div class="k-p-2 k-mt-1 k-shadow-md k-font-mono k-overflow-x-scroll k-whitespace-nowrap">
                            <div class="k-flex k-gap-3">
                                <strong>Patient</strong>
                                <div>
                                    <div><abbr title="Patient Identifier">ID</abbr>: {s.series.image.patientID}</div>
                                    <div>Name: {s.series.image.patientName}</div>
                                    {#if s.series.image.patientDateOfBirth}
                                        <div><abbr title="Date of Birth">DOB</abbr>: {s.series.image.patientDateOfBirth}</div>
                                    {/if}
                                </div>
                            </div>
                            <div class="k-flex k-gap-3">
                                <strong>Study&nbsp;&nbsp;</strong>
                                <div>
                                    <div>ID: {s.series.image.studyInstanceID}</div>
                                    <div>Date: {s.series.image.studyDate}</div>
                                </div>
                            </div>
                            <div class="k-flex k-gap-3">
                                <strong>Series&nbsp;</strong>
                                <div>
                                    {@render seriesDetails(s.series)}
                                </div>
                            </div>
                        </div>
                    </div>
                {:else if s.kind === 'warning'}
                    <div class="k-text-warning k-font-semibold">WARNING: {s.message}</div>
                {:else if s.kind === 'error'}
                    <div class="k-text-error k-font-semibold">ERROR: {s.message}</div>
                {/if}
                </li>
            {/each}
        </ul>

        {#if patients.length}
            <ul>
                {#each patients as patient}
                    <li class="k-p-2 k-mb-2 k-font-mono k-shadow-md k-overflow-x-scroll k-whitespace-nowrap">
                        <div class="k-flex k-gap-3">
                            <strong>Patient</strong>
                            <div>
                                <div><abbr title="Patient Identifier">ID</abbr>: {patient.image.patientID}</div>
                                <div>Name: {patient.image.patientName}</div>
                                {#if patient.image.patientDateOfBirth}
                                    <div><abbr title="Date of Birth">DOB</abbr>: {patient.image.patientDateOfBirth}</div>
                                {/if}

                                <div class="k-flex k-gap-3">
                                    <strong>Study</strong>
                                    <ul>
                                        {#each patient.studies.values() as study}
                                            <li>
                                                <div>
                                                    <div>ID: {study.image.studyInstanceID}</div>
                                                    <div>Date: {study.image.studyDate}</div>

                                                    <div class="k-flex k-gap-3">
                                                        <strong>Series</strong>
                                                        <ul>
                                                            {#each study.series.values() as series}
                                                                <li>
                                                                    <div role="button" tabindex="0"
                                                                         class="k-text-primary hover:k-bg-base-200"
                                                                         class:k-italic={series.image.seriesDescription?.toLowerCase().includes('axial')}
                                                                         onclick={() => { processImageSeries(series) }}
                                                                         onkeyup={(e) => { if (e.key === "Enter" || e.key === " ") processImageSeries(series) }}>
                                                                        {@render seriesDetails(series)}
                                                                    </div>
                                                                </li>
                                                            {/each}
                                                        </ul>
                                                    </div>
                                                </div>
                                            </li>
                                        {/each}
                                    </ul>
                                </div>
                            </div>
                        </div>
                    </li>
                {/each}
            </ul>
        {/if}

        {#if uploadImage}
            <div class="k-flex k-items-center k-gap-3 k-mt-5">
                <button class="k-btn" class:k-btn-primary={uploadStatus !== 'error'} class:k-btn-error={uploadStatus === 'error'}
                        disabled={uploadStatus !== 'idle'}
                        onclick={startUpload}>
                    Upload image
                </button>
                {#if uploadStatus !== 'idle'}
                    <div class="k-flex k-flex-col k-flex-grow k-justify-center k-gap-1">
                        <span class:k-text-error={uploadStatus === 'error'} class:k-font-semibold={uploadStatus === 'error'}>{uploadMessage}</span>
                        <progress class="k-progress k-progress-primary k-h-3" class:k-hidden={uploadStatus === 'error'} value={uploadProgress}></progress>
                    </div>
                {/if}
            </div>
        {/if}
    </div>
</div>
