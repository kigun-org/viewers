<script lang="ts">
    import {convertItkToVtkImage} from "@kitware/vtk.js/Common/DataModel/ITKHelper";
    import {loadImages, parseDICOMFiles} from "./dicomUtils.js";
    import {convertItkToNRRD} from "./nrrdUtils.js";
    import {Status} from "./Status.js";
    import {onMount} from "svelte";
    import '../../tailwind.css';

    let { fileList, outputNRRD = false, loadcomplete = undefined, upload = undefined } : {
        fileList: File[],
        outputNRRD?: boolean,
        loadcomplete?: (image: any) => void,
        upload?: (image: any, progressCallback: any) => Promise<void>
    } = $props()

    let image : any = $state(undefined)

    let statusMessages = $state([])
    let multipleSeriesMap = $state(null)

    let loaded = $state(0)
    let total = $state(100)
    let progress = $derived(loaded / total)
    let progressBarIndeterminate = $state(false)

    function progressCallback (event) {
        if (event.lengthComputable) {
            progressBarIndeterminate = false
            loaded = event.loaded
            total = event.total
        } else {
            progressBarIndeterminate = true
        }
    }

    let uploading = $state(false)
    let uploadComplete = $state(false)
    let uploadError = $state(false)
    let uploadMessage = $state('')
    let uploadProgress = $state(0)

    function uploadProgressCallback(event) {
        if (event.type === "loadstart") {
            uploading = true
            uploadMessage = 'Starting upload...'
            uploadProgress = 0
        } else if (event.type === "progress") {
            if (event.lengthComputable) {
                const loaded = event.loaded
                const total = event.total

                uploadMessage = (loaded / (1024 * 1024)).toFixed(1) + '/'
                    + (total / (1024 * 1024)).toFixed(1) + 'MB ('
                    + ((loaded / total) * 100).toFixed(0) + '%) uploaded.'
                uploadProgress = loaded / total
            }
        } else if (event.type === "loadend") {
            uploading = false
            uploadComplete = true
            uploadMessage = 'Upload complete.'
        } else if (event.type === "error") {
            uploading = false
            uploadError = true
            uploadMessage = `Error uploading file.`
        } else if (event.type === "timeout") {
            uploading = false
            uploadError = true
            uploadMessage = `File upload timed out.`
        } else if (event.type === "abort") {
            uploading = false
            uploadError = true
            uploadMessage = "Upload aborted."
        }
    }

    function updateState (message, status = Status.RUNNING, append = true) {
        statusMessages.forEach((s) => {
            if (s.status === Status.RUNNING) {
                s.status = Status.INFO
            }
        })

        if (append) {
            statusMessages.push({status: status, message: message})
        } else {
            statusMessages[statusMessages.length - 1] = {status: status, message: message}
        }

        return statusMessages
    }

    function processImageSeries (fileInfoList, appendState = false) {
        multipleSeriesMap = null

        statusMessages = updateState(
            {image: fileInfoList[0], length: fileInfoList.length},
            Status.INFO_DICOM,
            appendState)

        const totalSize = fileInfoList.reduce((acc, curr) => acc + curr.file.size, 0)
        statusMessages = updateState(`Loading images (${(totalSize / (1024 * 1024)).toFixed(1)} MB)`)

        loadImages(fileInfoList.map((result) => result.file), progressCallback)
            .then(convertItkImage)
    }

    function convertItkImage (itkImage) {
        statusMessages = updateState("Converting image")
        if (outputNRRD) {
            convertItkToNRRD(itkImage, progressCallback)
                .then((arrayBuffer) => {
                    image = arrayBuffer
                    if (loadcomplete) { loadcomplete(image) }
                    loaded = 0
                    progressBarIndeterminate = false
                    statusMessages = updateState('Done.', Status.INFO)
                })
        } else {
            const convert = async (itkImage) => convertItkToVtkImage(itkImage)
            convert(itkImage).then((vtkImage) => {
                image = vtkImage
                if (loadcomplete) { loadcomplete(image) }
                loaded = 0
                progressBarIndeterminate = false
                statusMessages = updateState('Done.', Status.INFO)
            })
        }
    }

    const getFirstImage = (map) => {
        const firstItem = map.values().next().value
        if (firstItem instanceof Array) {
            return firstItem[0]
        } else {
            return getFirstImage(firstItem)
        }
    }

    onMount(() => {
        statusMessages = [{status: Status.RUNNING, message: "Loading DICOM files"}]

        parseDICOMFiles(fileList, progressCallback)
            .then((fileList) => {
                const fileInfoList = fileList.filter((result) => result.isDICOM)

                statusMessages = updateState(
                    `Found ${fileInfoList.length} DICOM files.`,
                    Status.INFO, false)

                const groupedFileInfoMap = new Map()
                fileInfoList.forEach((fileInfo) => {
                    if (groupedFileInfoMap.has(fileInfo.patientID)) {
                        const studies = groupedFileInfoMap.get(fileInfo.patientID)

                        if (!studies.has(fileInfo.studyInstanceID)) {
                            studies.set(fileInfo.studyInstanceID, new Map([[fileInfo.seriesInstanceID, [fileInfo]]]))
                        } else {
                            const series = studies.get(fileInfo.studyInstanceID)

                            if (!series.has(fileInfo.seriesInstanceID)) {
                                series.set(fileInfo.seriesInstanceID, [fileInfo])
                            } else {
                                series.get(fileInfo.seriesInstanceID).push(fileInfo)
                            }
                        }
                    } else {
                        groupedFileInfoMap.set(fileInfo.patientID,
                            new Map([[fileInfo.studyInstanceID, new Map([[fileInfo.seriesInstanceID, [fileInfo]]])]]))
                    }
                })

                let multipleSeries = false
                if (groupedFileInfoMap.size > 1) {
                    statusMessages = updateState("Multiple patients found.", Status.WARNING)
                    multipleSeries = true
                } else {
                    const studies = groupedFileInfoMap.values().next().value
                    if (studies.size > 1) {
                        statusMessages = updateState("Multiple studies found.", Status.WARNING)
                        multipleSeries = true
                    } else {
                        const series = studies.values().next().value
                        if (series.size > 1) {
                            statusMessages = updateState("Multiple image series found.", Status.WARNING)
                            multipleSeries = true
                        }
                    }
                }

                if (multipleSeries) {
                    multipleSeriesMap = new Map([...groupedFileInfoMap.entries()].sort((a, b) => {
                        return getFirstImage(a[1]).patientName.localeCompare(getFirstImage(b[1]).patientName)
                    }))
                    statusMessages = updateState('Select image series to load:', Status.INFO)
                } else {
                    processImageSeries(fileInfoList, true)
                }
            })
            .catch((_) => {
                statusMessages = updateState('No DICOM files found.', Status.ERROR, false)
            })
    })
</script>

<div class="viewers">
    <div class="k-p-2">
        <ul>
            {#each statusMessages as s, index}
                <li class="k-mb-1">
                {#if s.status === Status.RUNNING}
                    <div class="k-flex k-flex-wrap k-items-center k-gap-2">
                        {s.message}

                        {#if index === statusMessages.length - 1}
                            {#if progressBarIndeterminate}
                                <span class="k-loading k-loading-dots k-loading-xs"></span>
                            {:else}
                                <progress class="k-progress k-max-w-32" value={progress}></progress>
                            {/if}
                        {/if}
                    </div>
                {:else if s.status === Status.INFO}
                    <div>
                        {s.message}
                    </div>
                {:else if s.status === Status.INFO_DICOM}
                    <div class="k-mb-1">
                        <div>DICOM series information</div>

                        <div class="k-p-2 k-mt-1 k-shadow-md k-font-mono k-overflow-x-scroll k-whitespace-nowrap">
                            <div class="k-flex k-gap-3">
                                <strong>Patient</strong>
                                <div>
                                    <div><abbr title="Patient Identifier">ID</abbr>: {s.message.image.patientID}</div>
                                    <div>Name: {s.message.image.patientName}</div>
                                    {#if s.message.image.patientDateOfBirth}
                                        <div><abbr title="Date of Birth">DOB</abbr>: {s.message.image.patientDateOfBirth}</div>
                                    {/if}
                                </div>
                            </div>
                            <div class="k-flex k-gap-3">
                                <strong>Study&nbsp;&nbsp;</strong>
                                <div>
                                    <div>ID: {s.message.image.studyInstanceID}</div>
                                    <div>Date: {s.message.image.studyDate}</div>
                                </div>
                            </div>
                            <div class="k-flex k-gap-3">
                                <strong>Series&nbsp;</strong>
                                <div>
                                    <div>ID: {s.message.image.seriesInstanceID}</div>
                                    {#if s.message.image.seriesDescription}<div>Description: {s.message.image.seriesDescription}</div>{/if}
                                    <small class="k-whitespace-nowrap">{s.message.length} images</small>
                                </div>
                            </div>
                        </div>
                    </div>
                {:else if s.status === Status.WARNING}
                    <div class="k-text-warning k-font-semibold">WARNING: {s.message}</div>
                {:else if s.status === Status.ERROR}
                    <div class="k-text-error k-font-semibold">ERROR: {s.message}</div>
                {/if}
                </li>
            {/each}
        </ul>

        {#if multipleSeriesMap}
            <ul>
                {#each multipleSeriesMap as [patient, studiesMap]}
                    <li class="k-p-2 k-mb-2 k-font-mono k-shadow-md k-overflow-x-scroll k-whitespace-nowrap">
                        <div class="k-flex k-gap-3">
                            <strong>Patient</strong>
                            <div>
                                <div><abbr title="Patient Identifier">ID</abbr>: {patient}</div>
                                <div>Name: {getFirstImage(studiesMap).patientName}</div>
                                {#if getFirstImage(studiesMap).patientDateOfBirth}
                                    <div><abbr title="Date of Birth">DOB</abbr>: {getFirstImage(studiesMap).patientDateOfBirth}</div>
                                {/if}

                                <div class="k-flex k-gap-3">
                                    <strong>Study</strong>
                                    <ul>
                                        {#each studiesMap as [study, seriesMap]}
                                            <li>
                                                <div>
                                                    <div>ID: {study}</div>
                                                    <div>Date: {getFirstImage(seriesMap).studyDate}</div>

                                                    <div class="k-flex k-gap-3">
                                                        <strong>Series</strong>
                                                        <ul>
                                                            {#each seriesMap as [series, images]}
                                                                <li>
                                                                    <div role="button" tabindex="0"
                                                                         class="k-text-primary hover:k-bg-base-200"
                                                                         class:k-italic={images[0].seriesDescription.toLowerCase().includes('axial')}
                                                                         onclick={() => { processImageSeries(images) }}
                                                                         onkeyup={(e) => { if (e.key === "Enter" || e.key === " ") processImageSeries(images) }}>
                                                                        <div>ID: {series}</div>
                                                                        {#if images[0].seriesDescription}<div>Description: {images[0].seriesDescription}</div>{/if}
                                                                        <small>{images.length} images</small>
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

        {#if upload && image}
            <div class="k-flex k-items-center k-gap-3 k-mt-5">
                <button class="k-btn" class:k-btn-primary={!uploadError} class:k-btn-error={uploadError}
                        disabled={uploading || uploadComplete || uploadError}
                        onclick={() => upload(image, uploadProgressCallback)}>
                    Upload image
                </button>
                {#if uploading || uploadComplete || uploadError}
                    <div class="k-flex k-flex-col k-flex-grow k-justify-center k-gap-1">
                        <span class:k-text-error={uploadError} class:k-font-semibold={uploadError}>{uploadMessage}</span>
                        <progress class="k-progress k-progress-primary k-h-3" class:k-hidden={uploadError} value={uploadProgress}></progress>
                    </div>
                {/if}
            </div>
        {/if}
    </div>
</div>