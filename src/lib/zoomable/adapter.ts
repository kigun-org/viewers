import {ShapeType, type FormatAdapter, type ImageAnnotation, type ParseResult} from '@annotorious/openseadragon';
import type {Annotation} from '$lib/types';

export function isImageSelector(selector: unknown): selector is ImageAnnotation['target']['selector'] {
    if (!selector || typeof selector !== 'object' || !('type' in selector) ||
        !('geometry' in selector) || !selector.geometry || typeof selector.geometry !== 'object') return false;
    return Object.values(ShapeType).some(type => type === selector.type) && 'bounds' in selector.geometry;
}

export class AnnotationAdapter implements FormatAdapter<ImageAnnotation, Annotation> {
    parse({selector, ...metadata}: Annotation): ParseResult<ImageAnnotation> {
        if (!isImageSelector(selector)) return {error: new Error('Invalid image annotation selector.')};
        return {
            parsed: {
                id: metadata.id,
                target: {annotation: metadata.id, selector},
                bodies: [],
                properties: metadata,
            }
        };
    }

    serialize(core: ImageAnnotation): Annotation {
        return {
            motivation: 'identifying',
            ...core.properties,
            id: core.id as Annotation['id'],
            selector: core.target.selector,
        };
    }
}
