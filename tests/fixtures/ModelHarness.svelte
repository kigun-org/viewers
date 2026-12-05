<script lang="ts">
    import Model from '/src/lib/Model.svelte';
    import type {Annotation, GLTFModelResource} from '/src/lib/types';

    let {options}: {options: URLSearchParams} = $props();
    const owner = {id: 1, username: 'owner'};
    function pin(value: string, creator = owner): Annotation {
        return {
            id: crypto.randomUUID(), motivation: 'identifying', creator, body: {value},
            selector: {position: '-0.3m 0m 0m', normal: '0m 0m 1m'},
        };
    }

    // svelte-ignore state_referenced_locally
    const original: GLTFModelResource = {
        type: 'MODEL_GLTF', name: 'Original model', url: options.get('source') ?? '/original.glb',
        poster: '/test-poster.svg', annotations: [pin('Owned pin'), pin('Other pin', {id: 2, username: 'other'})],
    };
    const replacement: GLTFModelResource = {
        type: 'MODEL_GLTF', name: 'Replacement model', url: '/replacement.glb', annotations: [pin('Replacement pin')],
    };
    // svelte-ignore state_referenced_locally
    let resources = $state.raw<readonly GLTFModelResource[]>(options.has('empty') ? []
        : options.has('multiple') ? [original, replacement] : [original]);
    let mounted = $state(true);
    let deferLoad = $state(false);
    let aborts = $state(0);
    let result = $state('');
    let resolveLoad: ((items: Annotation[]) => void) | undefined;

    function load(resource: GLTFModelResource, signal: AbortSignal) {
        if (deferLoad && resource === original) {
            signal.addEventListener('abort', () => { aborts++; });
            return new Promise<Annotation[]>(resolve => { resolveLoad = resolve; });
        }
        return resource.annotations ?? [];
    }

    function save(action: 'create' | 'update', resource: GLTFModelResource, annotation: Annotation) {
        result = JSON.stringify({action, model: resource.name, annotation});
        return {
            ...annotation,
            id: action === 'create' ? '00000000-0000-4000-a000-000000000001' as const : annotation.id,
            body: {value: `Saved ${annotation.body?.value}`},
            creator: annotation.creator ?? owner,
        };
    }
</script>

{#if mounted}
    <div class="embed">
        <Model {resources} autoload={options.has('auto')} baseURL="/extra"
               annotationAccess={options.has('edit') ? {mode: 'edit'} : {mode: 'interact', userId: owner.id}}
               onannotationload={load}
               onannotationcreate={(resource, annotation) => save('create', resource, annotation)}
               onannotationupdate={(resource, annotation) => save('update', resource, annotation)}
               onannotationdelete={(resource, id) => { result = `delete ${resource.name} ${id}`; }}
               onscreenshot={blob => { result = `${blob.type} ${blob.size}`; }}/>
    </div>
{/if}
<label><input type="checkbox" bind:checked={deferLoad}/> Defer annotation load</label>
<button type="button" onclick={() => { resources = [replacement]; }}>Replace model</button>
<button type="button" onclick={() => { resources = [original]; }}>Restore original model</button>
<button type="button" onclick={() => resolveLoad?.([pin('Stale pin')])}>Finish old annotation load</button>
<button type="button" onclick={() => { mounted = !mounted; }}>{mounted ? 'Unmount viewer' : 'Mount viewer'}</button>
<output aria-label="Callback result">{result}</output>
<output aria-label="Aborted annotation loads">{aborts}</output>
