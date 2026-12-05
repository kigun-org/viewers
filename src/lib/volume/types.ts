import type vtkPolyData from '@kitware/vtk.js/Common/DataModel/PolyData'
import type vtkImageData from '@kitware/vtk.js/Common/DataModel/ImageData'
import type {RGBColor} from '@kitware/vtk.js/types'
import type {ScreenshotHandler} from '../types'

export type ModelParams = {
    color: RGBColor
    opacity: number
}

export type VolumeParams = {
    window: number
    level: number
    color_transfer: [intensity: number, red: number, green: number, blue: number][]
    piecewise: [intensity: number, opacity: number][]
    shading: boolean
    rgb?: boolean
    normalize_range?: boolean
    ambient?: number
    diffuse?: number
    specular?: number
    specular_power?: number
    sample_distance?: number
}

export type ModelResource = { type: 'MODEL', url: string, params?: Partial<ModelParams> | null }
export type VolumeResource = { type: 'VOLUME', url: string, params?: Partial<VolumeParams> | null }
export type SceneResource = ModelResource | VolumeResource

export type VolumeProps = {
    resources: readonly SceneResource[]
    autoload?: boolean
    startMaximized?: boolean
    mediaURL?: string
    onscreenshot?: ScreenshotHandler
}

export type LoadedModel = { source: vtkPolyData, params: ModelParams }
export type LoadedVolume = { source: vtkImageData, params: VolumeParams }
export type LoadedScene = { models: LoadedModel[], volume?: LoadedVolume }

export type DisplayModel = LoadedModel & { visible: boolean, hasTexture: boolean, showTexture: boolean }
export type Clip = { enabled: boolean, min: number, max: number, position: number }
export type DisplayVolume = LoadedVolume & { visible: boolean, clip: Clip }
