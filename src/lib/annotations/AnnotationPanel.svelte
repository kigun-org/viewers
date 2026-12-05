<script lang="ts">
    import type {Snippet} from 'svelte';
    import Pencil from '@lucide/svelte/icons/pencil';
    import Trash from '@lucide/svelte/icons/trash';
    import type {Annotation} from '$lib/types';
    import type {AnnotationState} from './annotations.svelte';

    let {
        annotations,
        visible,
        ontoggle,
        visibilityLabel = 'Show annotations',
        visibilityControls,
        selected,
        children,
    }: {
        annotations: AnnotationState,
        visible: boolean,
        ontoggle: () => void,
        visibilityLabel?: string,
        visibilityControls?: Snippet,
        selected?: Annotation['id'],
        children?: Snippet,
    } = $props();

    function edit(annotation: Annotation) {
        const label = prompt('Please enter annotation name', annotation.body?.value ?? '');
        if (label !== null) {
            void annotations.update({...annotation, body: {...annotation.body, value: label.trim()}});
        }
    }

    function remove(annotation: Annotation) {
        if (confirm('Are you sure you want to delete the annotation?')) {
            void annotations.delete(annotation);
        }
    }
</script>

<div class="annotation-panel">
    <div class="flex items-center gap-3">
        <label class="fieldset-label">
            <input type="checkbox" class="checkbox checkbox-sm" checked={visible} onchange={ontoggle}/>
            {visibilityLabel}
        </label>
        {#if visible}{@render visibilityControls?.()}{/if}
    </div>
    {#if annotations.error}
        <p role="alert">{annotations.error}</p>
    {/if}
    {#if annotations.busy}
        <p role="status">Working on annotations…</p>
    {/if}
    {#if visible}
        <ul>
            {#each annotations.items as annotation (annotation.id)}
                {@const label = annotation.body?.value || 'Untitled'}
                <li class:selected={selected === annotation.id}>
                    <span>{label}</span>
                    {#if annotations.canUpdate(annotation)}
                        <button type="button" class="btn btn-sm btn-square btn-outline" disabled={annotations.busy}
                                aria-label={`Edit ${label}`} title={`Edit ${label}`} onclick={() => edit(annotation)}>
                            <Pencil aria-hidden="true" />
                        </button>
                    {/if}
                    {#if annotations.canDelete(annotation)}
                        <button type="button" class="btn btn-sm btn-square btn-outline btn-error" disabled={annotations.busy}
                                aria-label={`Delete ${label}`} title={`Delete ${label}`} onclick={() => remove(annotation)}>
                            <Trash aria-hidden="true" />
                        </button>
                    {/if}
                </li>
            {:else}
                {#if !annotations.busy}<li>No annotations</li>{/if}
            {/each}
        </ul>
        {@render children?.()}
    {/if}
</div>

<style>
    .annotation-panel {
        display: grid;
        gap: 0.5rem;
        min-width: 11rem;
    }

    label {
        display: flex;
        align-items: center;
        gap: 0.5rem;
    }

    ul {
        display: grid;
        gap: 0.25rem;
        padding: 0;
        margin: 0;
        list-style: none;
    }

    li {
        display: flex;
        align-items: center;
        gap: 0.375rem;
    }

    li span {
        flex: 1;
        overflow-wrap: anywhere;
    }

    li.selected span {
        font-weight: 600;
    }
</style>
