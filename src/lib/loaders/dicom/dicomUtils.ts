import {readDicomTags, readImageDicomFileSeriesWorkerFunction, setPipelinesBaseUrl} from '@itk-wasm/dicom'
import {createWebWorker, type Image} from 'itk-wasm'
import {wrapImplicitVR} from './implicitVR'

setPipelinesBaseUrl(import.meta.env.BASE_URL + 'pipelines')

export type Slice = {
    file: File
    patientID: string
    patientName?: string
    patientDateOfBirth?: string
    studyInstanceID: string
    studyDate?: string
    seriesInstanceID: string
    seriesDescription?: string
    sopInstanceUID?: string
    frames: number
}

export type Series = {image: Slice, files: File[]}
type Study = {image: Slice, series: Map<string | Slice, Series>}
export type Patient = {image: Slice, studies: Map<string, Study>}

export async function withWorker<T>(run: (worker: Worker) => Promise<T>): Promise<T> {
    const worker = await createWebWorker()
    try {
        return await run(worker)
    } finally {
        worker.terminate()
    }
}

export async function parseDICOMFiles(fileList: FileList | readonly File[], report: (loaded: number, total: number) => void, signal: AbortSignal) {
    const files = Array.from(fileList)
    const slices: Slice[] = []
    const seenInstances = new Set<string>()
    let duplicates = 0
    let missingUIDs = 0
    report(0, files.length)

    // Reuse a worker for up to 200 files, then release its WASM memory.
    const batchSize = 200
    for (let start = 0; start < files.length; start += batchSize) {
        await withWorker(async worker => {
            for (let i = start; i < Math.min(start + batchSize, files.length); i++) {
                signal.throwIfAborted()
                let file = files[i]
                let tags: Map<string, string>
                try {
                    const buffer = await file.arrayBuffer()
                    const wrapped = wrapImplicitVR(file, buffer)
                    const result = await readDicomTags(wrapped ?? {path: file.name, data: new Uint8Array(buffer)}, {
                        webWorker: worker,
                        tagsToRead: {tags: ['0010|0020', '0010|0010', '0010|0030', '0008|0021', '0008|103e',
                            '0020|000d', '0020|000e', '0008|0018', '0028|0008']},
                    })
                    file = wrapped ?? file
                    tags = new Map(result.tags)
                } catch {
                    // Directories often contain files that are not readable DICOM.
                    continue
                } finally {
                    if (!signal.aborted) report(i + 1, files.length)
                }

                const studyInstanceID = tags.get('0020|000d')?.trim()
                const seriesInstanceID = tags.get('0020|000e')?.trim()
                if (!studyInstanceID || !seriesInstanceID) {
                    missingUIDs++
                    continue
                }
                const patientID = tags.get('0010|0020') ?? ''
                const sopInstanceUID = tags.get('0008|0018')?.trim()
                if (sopInstanceUID) {
                    const key = JSON.stringify([patientID, studyInstanceID, seriesInstanceID, sopInstanceUID])
                    if (seenInstances.has(key)) {
                        duplicates++
                        continue
                    }
                    seenInstances.add(key)
                }
                const frames = Number(tags.get('0028|0008'))
                slices.push({
                    file, patientID, studyInstanceID, seriesInstanceID, sopInstanceUID,
                    frames: Number.isSafeInteger(frames) && frames > 1 ? frames : 1,
                    patientName: tags.get('0010|0010'),
                    patientDateOfBirth: tags.get('0010|0030'),
                    studyDate: tags.get('0008|0021'),
                    seriesDescription: tags.get('0008|103e'),
                })
            }
        })
        signal.throwIfAborted()
    }
    return {slices, missingUIDs, duplicates}
}

export function groupSlices(slices: Slice[]): Patient[] {
    const patients = new Map<string, Patient>()
    for (const slice of slices) {
        let patient = patients.get(slice.patientID)
        if (!patient) {
            patient = {image: slice, studies: new Map()}
            patients.set(slice.patientID, patient)
        }
        let study = patient.studies.get(slice.studyInstanceID)
        if (!study) {
            study = {image: slice, series: new Map()}
            patient.studies.set(slice.studyInstanceID, study)
        }
        // Each multiframe file is already a volume, even if other files share its Series UID.
        const key = slice.frames > 1 ? slice : slice.seriesInstanceID
        let series = study.series.get(key)
        if (!series) {
            series = {image: slice, files: []}
            study.series.set(key, series)
        }
        series.files.push(slice.file)
    }
    return [...patients.values()].sort((a, b) => (a.image.patientName ?? '').localeCompare(b.image.patientName ?? ''))
}

export async function loadImages(files: File[], signal: AbortSignal): Promise<Image> {
    const uniqueNames = new Set(files.map(file => file.name)).size === files.length
    const inputs = await Promise.all(files.map(async (file, index) => ({
        // Files in different input directories can have the same basename.
        path: uniqueNames ? file.name : `${index}.dcm`,
        data: new Uint8Array(await file.arrayBuffer()),
    })))
    signal.throwIfAborted()
    // The unsorted-series reader uses one worker. Own it even if the decoder rejects.
    return withWorker(async worker => {
        const {outputImage} = await readImageDicomFileSeriesWorkerFunction(inputs, false, {webWorker: worker})
        return outputImage
    })
}
