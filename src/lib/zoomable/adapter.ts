import type {FormatAdapter} from "@annotorious/core";
import type {Annotation, ParseResult} from "@annotorious/openseadragon";
import type {Annotation as ZoomableAnnotation} from "$lib/base/types.ts";

export class AnnotationAdapter implements FormatAdapter<Annotation, ZoomableAnnotation> {
    parse(serialized: ZoomableAnnotation): ParseResult<Annotation> {
        return {
            parsed: {
                id: serialized.id,
                target: {
                    id: serialized.target,
                    selector: serialized.selector
                },
                bodies: [
                    {
                        annotation: serialized.id,
                        body: serialized.body
                    }
                ],
                created: serialized.created,
                creator: serialized.creator,
                modified: serialized.modified
            }
        }
    }

    serialize(core: Annotation): ZoomableAnnotation {
        const result: ZoomableAnnotation = {
            id: core.id,
            motivation: 'identifying',
            target: core.target.id,
            selector: core.target.selector,
        }

        if (core.bodies[0]?.value) {
            result.body = { value: core.bodies[0].value }
        }

        return result
    }
}