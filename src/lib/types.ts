import type { Annotation } from './base/types';
import type { SceneResource } from './volume/types';

export type { Annotation } from './base/types';
export type { VolumeProps } from './volume/types';

export enum ResourceType {
    MODEL = 'MODEL',
    VOLUME = 'VOLUME',
    MODEL_AR = 'MODEL_AR',
    IMAGE_TILED = 'IMAGE_TILED',
    VOLUME_TILED = 'VOLUME_TILED',
}

export type TileResource = { type: 'VOLUME_TILED'; url: string; name?: string };
export type ZoomableResource = {
    type: 'IMAGE_TILED';
    url: string;
    name?: string;
    params?: { mpp?: number };
    annotations?: readonly Annotation[];
};
export type ARModelResource = {
    type: 'MODEL_AR';
    url: string;
    name?: string;
    poster?: string;
    annotations?: readonly Annotation[];
};
export type Resource = SceneResource | TileResource | ZoomableResource | ARModelResource;

export type ScreenshotHandler = (image: Blob) => void | Promise<void>;
export type AnnotationAccess = { userId?: number; mode?: 'edit' | 'interact' };
type Result<T> = T | Promise<T>;
export interface AnnotationCallbacks<R> {
    annotationAccess?: AnnotationAccess;
    onannotationload?: (resource: R, signal: AbortSignal) => Result<readonly Annotation[]>;
    onannotationcreate?: (resource: R, annotation: Annotation) => Result<Annotation>;
    onannotationupdate?: (resource: R, annotation: Annotation) => Result<Annotation>;
    onannotationdelete?: (resource: R, id: Annotation['id']) => Result<void>;
}
