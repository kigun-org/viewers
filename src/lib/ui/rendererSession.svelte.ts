import {untrack} from 'svelte';
import type {ViewerStatus} from './ViewerFrame.svelte';

// Model and Zoomable report readiness from the renderer after it has mounted.
export function createRendererSession<R extends {url: string}>(
    getResource: () => R | undefined,
    getAutoload: () => boolean,
) {
    function newSession(resource: R | undefined) {
        let status = $state<ViewerStatus>(resource ? 'waiting' : 'failed');
        let error = $state('');

        return {
            resource,
            url: resource?.url,
            get status() { return status; },
            get error() { return error; },
            start() { if (status === 'waiting') status = 'loading'; },
            ready() { if (status === 'loading') status = 'ready'; },
            fail(message: string) {
                error = message;
                status = 'failed';
            },
        };
    }

    let current = $derived(newSession(getResource()));
    $effect(() => {
        const session = current;
        if (getAutoload()) untrack(session.start);
    });
    return () => current;
}
