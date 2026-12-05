<script lang="ts">
    import Zoomable from '/src/lib/Zoomable.svelte';
    import type {Annotation, ZoomableResource} from '/src/lib/types';

    let {resource}: {resource: ZoomableResource} = $props();
    const owner = {id: 1, username: 'owner'};
    function annotation(name: string, x: number, creator = owner): Annotation {
        return {
            id: crypto.randomUUID(), motivation: 'identifying', creator, body: {value: name},
            selector: {type: 'RECTANGLE', geometry: {
                x, y: 200, w: 160, h: 160, bounds: {minX: x, minY: 200, maxX: x + 160, maxY: 360},
            }},
        };
    }

    // svelte-ignore state_referenced_locally
    const original: ZoomableResource = {...resource, name: 'Original image', annotations: [
            annotation('Owned region', 200), annotation('Other region', 500, {id: 2, username: 'other'}),
        ]};
    let resources = $state.raw<readonly ZoomableResource[]>([original]);
    let result = $state('');
    let submittedWidth = $state<number>();
    let rejectWrite = $state(false);
    let deferLoad = $state(false);
    let resolveLoad: ((items: Annotation[]) => void) | undefined;

    function load(resource: ZoomableResource, signal: AbortSignal) {
        if (deferLoad && resource.name === 'Original image') {
            signal.addEventListener('abort', () => { result = 'Load aborted'; });
            return new Promise<Annotation[]>(resolve => { resolveLoad = resolve; });
        }
        if (deferLoad) throw new Error('Load unavailable');
        return resource.annotations ?? [];
    }

    function change(action: 'create' | 'update', resource: ZoomableResource, annotation: Annotation) {
        const selector = annotation.selector as {type?: string; geometry?: {w?: number}} | undefined;
        submittedWidth = selector?.geometry?.w;
        if (rejectWrite) {
            if (annotation.body) annotation.body.value = 'Unsaved mutation';
            throw new Error('Writes disabled');
        }
        result = `${action} ${resource.name} ${selector?.type}`;
        return {...annotation, creator: annotation.creator ?? owner};
    }

    function remove(resource: ZoomableResource, id: Annotation['id']) {
        if (rejectWrite) throw new Error('Writes disabled');
        result = `delete ${resource.name} ${id}`;
    }
</script>

<Zoomable {resources} annotationAccess={{mode: 'interact', userId: owner.id}}
          onannotationload={load} onannotationcreate={(resource, a) => change('create', resource, a)}
          onannotationupdate={(resource, a) => change('update', resource, a)} onannotationdelete={remove}
          onscreenshot={blob => { result = `${blob.type} ${blob.size}`; }}/>
<label><input type="checkbox" bind:checked={rejectWrite}/> Reject writes</label>
<label><input type="checkbox" bind:checked={deferLoad}/> Defer load</label>
<button type="button" onclick={() => { resources = [{...resource, name: 'Replacement image', annotations: [annotation('Replacement region', 200)]}]; }}>
    Replace image
</button>
<button type="button" onclick={() => { resources = [original]; }}>Restore original image</button>
<button type="button" onclick={() => resolveLoad?.([annotation('Stale region', 200)])}>Finish old load</button>
<output data-submitted-width={submittedWidth}>{result}</output>
