import {untrack} from 'svelte';
import type {Annotation, AnnotationCallbacks} from '$lib/types';

type AnnotatedResource = {annotations?: readonly Annotation[]};

export function createAnnotations<R extends AnnotatedResource>(
    getResource: () => R | undefined,
    getCallbacks: () => AnnotationCallbacks<R>,
    isReady: () => boolean,
) {
    let items = $state.raw<readonly Annotation[]>([]);
    let busy = $state(false);
    let error = $state<string>();
    let session: {resource: R; signal: AbortSignal} | undefined;

    function isCurrent(candidate: typeof session) {
        return candidate && candidate === session && !candidate.signal.aborted &&
            getResource() === candidate.resource && isReady();
    }

    $effect(() => {
        const resource = getResource();
        const ready = isReady();
        const load = untrack(() => getCallbacks().onannotationload);
        const controller = new AbortController();

        items = resource?.annotations ?? [];
        error = undefined;
        busy = false;

        if (resource && ready) {
            const current = {resource, signal: controller.signal};
            session = current;

            if (load) {
                busy = true;
                untrack(() => { void loadAnnotations(current, load); });
            }
        }

        return () => controller.abort();
    });

    async function loadAnnotations(
        current: NonNullable<typeof session>,
        load: NonNullable<AnnotationCallbacks<R>['onannotationload']>,
    ) {
        try {
            const loaded = await load(current.resource, current.signal);
            if (isCurrent(current)) items = loaded;
        } catch (cause) {
            if (isCurrent(current)) error = message('load', cause);
        } finally {
            if (isCurrent(current)) busy = false;
        }
    }

    function canChange(annotation: Annotation) {
        const {mode, userId} = getCallbacks().annotationAccess ?? {};
        return mode === 'edit' || (
            mode === 'interact' && userId !== undefined && userId === annotation.creator?.id
        );
    }

    function canCreate() {
        const {annotationAccess, onannotationcreate} = getCallbacks();
        return !!annotationAccess?.mode && !!onannotationcreate;
    }

    async function write(
        action: 'create' | 'update' | 'delete',
        save: (resource: R) => Promise<readonly Annotation[]>,
    ) {
        const current = session;
        if (!current || !isCurrent(current) || busy) return;

        busy = true;
        error = undefined;
        try {
            const saved = await save(current.resource);
            if (isCurrent(current)) items = saved;
        } catch (cause) {
            if (isCurrent(current)) error = message(action, cause);
        } finally {
            if (isCurrent(current)) busy = false;
        }
    }

    return {
        get items() { return items; },
        get busy() { return busy; },
        get error() { return error; },
        get available() {
            return items.length > 0 || !!getCallbacks().onannotationload || canCreate();
        },
        get canCreate() { return canCreate(); },
        canUpdate(annotation: Annotation) {
            return !!getCallbacks().onannotationupdate && canChange(annotation);
        },
        canDelete(annotation: Annotation) {
            return !!getCallbacks().onannotationdelete && canChange(annotation);
        },
        async create(annotation: Annotation) {
            const create = getCallbacks().onannotationcreate;
            if (!create || !canCreate()) return;
            await write('create', async resource => {
                const saved = await create(resource, $state.snapshot(annotation));
                return [...items.filter(item => item.id !== saved.id), saved];
            });
        },
        async update(annotation: Annotation) {
            const update = getCallbacks().onannotationupdate;
            const previous = items.find(item => item.id === annotation.id);
            if (!update || !previous || !canChange(previous)) return;
            await write('update', async resource => {
                const saved = await update(resource, $state.snapshot(annotation));
                return items.map(item => item.id === previous.id ? saved : item);
            });
        },
        async delete(annotation: Annotation) {
            const remove = getCallbacks().onannotationdelete;
            const previous = items.find(item => item.id === annotation.id);
            if (!remove || !previous || !canChange(previous)) return;
            await write('delete', async resource => {
                await remove(resource, annotation.id);
                return items.filter(item => item.id !== annotation.id);
            });
        },
    };
}

function message(action: string, cause: unknown) {
    const details = cause instanceof Error ? cause.message : String(cause);
    return `Could not ${action} annotation${action === 'load' ? 's' : ''}${details ? `: ${details}` : '.'}`;
}

export type AnnotationState = ReturnType<typeof createAnnotations>;
