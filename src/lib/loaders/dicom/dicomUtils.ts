import {readDicomTags, readImageDicomFileSeriesWorkerFunction, setPipelinesBaseUrl} from '@itk-wasm/dicom'
import {createWebWorker, type Image} from 'itk-wasm'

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
}

export type Series = {image: Slice, files: File[]}
type Study = {image: Slice, series: Map<string, Series>}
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
    let missingUIDs = 0
    report(0, files.length)

    // Reuse a worker for up to 200 files, then release its WASM memory.
    const batchSize = 200
    for (let start = 0; start < files.length; start += batchSize) {
        await withWorker(async worker => {
            for (let i = start; i < Math.min(start + batchSize, files.length); i++) {
                signal.throwIfAborted()
                const file = files[i]
                let tags: Map<string, string>
                try {
                    const result = await readDicomTags(file, {
                        webWorker: worker,
                        tagsToRead: {tags: ['0010|0020', '0010|0010', '0010|0030', '0008|0021', '0008|103e', '0020|000d', '0020|000e']},
                    })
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
                slices.push({
                    file, studyInstanceID, seriesInstanceID,
                    patientID: tags.get('0010|0020') ?? '',
                    patientName: tags.get('0010|0010'),
                    patientDateOfBirth: tags.get('0010|0030'),
                    studyDate: tags.get('0008|0021'),
                    seriesDescription: tags.get('0008|103e'),
                })
            }
        })
        signal.throwIfAborted()
    }
    return {slices, missingUIDs}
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
        let series = study.series.get(slice.seriesInstanceID)
        if (!series) {
            series = {image: slice, files: []}
            study.series.set(slice.seriesInstanceID, series)
        }
        series.files.push(slice.file)
    }
    return [...patients.values()].sort((a, b) => (a.image.patientName ?? '').localeCompare(b.image.patientName ?? ''))
}

export async function loadImages(files: File[], signal: AbortSignal): Promise<Image> {
    const inputs = await Promise.all(files.map(async file => ({
        path: file.name,
        data: new Uint8Array(await file.arrayBuffer()),
    })))
    signal.throwIfAborted()
    // The unsorted-series reader uses one worker. Own it even if the decoder rejects.
    return withWorker(async worker => {
        const {outputImage} = await readImageDicomFileSeriesWorkerFunction(inputs, false, {webWorker: worker})
        return outputImage
    })
}
