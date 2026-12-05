import vtkXMLPolyDataReader from '@kitware/vtk.js/IO/XML/XMLPolyDataReader.js'
import vtkSTLReader from '@kitware/vtk.js/IO/Geometry/STLReader.js'
import vtkPLYReader from '@kitware/vtk.js/IO/Geometry/PLYReader.js'
import {emptyInputMessage} from '../ui/resourceInput'
import {trackDownload, type DownloadProgress} from '../download'
import {readVolume} from './readVolume'
import type {LoadedModel, LoadedScene, LoadedVolume, ModelResource, SceneResource} from './types'

const modelReaders = {stl: vtkSTLReader, ply: vtkPLYReader, vtp: vtkXMLPolyDataReader}

function modelExtension(url: string) {
    return url.split(/[?#]/, 1)[0].split('.').pop()?.toLowerCase()
}

function modelReader(url: string) {
    const extension = modelExtension(url)
    return extension && Object.hasOwn(modelReaders, extension)
        ? modelReaders[extension as keyof typeof modelReaders]
        : undefined
}

export function validateResources(resources: readonly SceneResource[]) {
    if (!Array.isArray(resources) || resources.length === 0) return emptyInputMessage
    let numberOfVolumes = 0
    for (const resource of resources) {
        if (resource?.type !== 'MODEL' && resource?.type !== 'VOLUME') return 'Unsupported scene resource type.'
        if (typeof resource.url !== 'string' || !resource.url.trim()) return 'Each scene resource requires a URL.'
        if (resource.type === 'MODEL' && !modelReader(resource.url)) return 'Unsupported model format: ' + resource.url
        if (resource.type === 'VOLUME' && ++numberOfVolumes > 1) return 'Multiple volumes are not supported.'
    }
    return ''
}

async function fetchData(url: string, signal: AbortSignal, progress: (value: DownloadProgress) => void) {
    const response = await fetch(url, {signal})
    if (!response.ok || !response.body) throw new Error(`Could not fetch ${url} (HTTP ${response.status}).`)
    const stream = response.body.pipeThrough(trackDownload(response.headers, progress))
    return new Response(stream).arrayBuffer()
}

function readModel(resource: ModelResource, bytes: ArrayBuffer): LoadedModel {
    const reader = modelReader(resource.url)?.newInstance()
    if (!reader) throw new Error('Unsupported model format: ' + resource.url)
    try {
        reader.parseAsArrayBuffer(bytes)
        const source = reader.getOutputData<LoadedModel['source'] | null>()
        if (!source?.isA('vtkPolyData')) throw new Error('Could not read polygon data.')
        return {source, params: {color: [0.8, 0.8, 1], opacity: 1, ...resource.params}}
    } finally {
        reader.delete()
    }
}

export function deleteScene(scene: LoadedScene) {
    for (const model of scene.models) model.source.delete()
    scene.volume?.source.delete()
}

export async function loadScene(
    resources: readonly SceneResource[],
    mediaURL: string,
    signal: AbortSignal,
    updateProgress: (index: number, progress: DownloadProgress) => void,
): Promise<LoadedScene> {
    const completed: (LoadedModel | LoadedVolume)[] = []
    let failed = false
    try {
        const results = await Promise.all(resources.map(async (resource, index) => {
            const bytes = await fetchData(mediaURL + resource.url, signal, progress => updateProgress(index, progress))
            signal.throwIfAborted()
            if (failed) return
            const part = resource.type === 'VOLUME'
                ? {type: resource.type, data: await readVolume(resource, bytes)}
                : {type: resource.type, data: readModel(resource, bytes)}
            if (signal.aborted || failed) {
                part.data.source.delete()
                signal.throwIfAborted()
                return
            }
            completed.push(part.data)
            return part
        }))
        signal.throwIfAborted()
        const scene: LoadedScene = {models: []}
        for (const item of results) {
            if (item?.type === 'MODEL') scene.models.push(item.data)
            if (item?.type === 'VOLUME') scene.volume = item.data
        }
        return scene
    } catch (cause) {
        failed = true
        for (const result of completed) result.source.delete()
        throw cause
    }
}
