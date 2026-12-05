<script module lang="ts">
    import type { Snippet } from 'svelte';
    import type { ResourceDownload } from '../download';

    export type ViewerStatus = 'waiting' | 'loading' | 'ready' | 'failed';
    export interface FrameProps {
        label: string;
        status: ViewerStatus;
        error?: string;
        onload?: () => void;
        downloads?: readonly ResourceDownload[];
        children?: Snippet;
        mountWhileLoading?: boolean;
        loadingToolbar?: Snippet;
        poster?: string;
    }
</script>

<script lang="ts">
    import CircleX from '@lucide/svelte/icons/circle-x';
    import Download from '@lucide/svelte/icons/download';
    import DownloadPanel from './DownloadPanel.svelte';
    import ViewerControls from './ViewerControls.svelte';
    import '../fonts.css';
    import controls from '../four-pane-viewer.css?inline';

    let { label, status, error, onload, downloads, children, mountWhileLoading, loadingToolbar, poster }: FrameProps = $props();
    let frame: HTMLDivElement;
    const errorId = $props.id();

    function activate() {
        frame.focus();
        onload?.();
    }
</script>

<svelte:element this={'style'}>{controls}</svelte:element>
<div class="viewer rounded-box border border-base-300 bg-base-100 text-base-content"
     role="group" tabindex="-1" aria-label={label} bind:this={frame}>
    <span role="status" class="sr-only">{status === 'ready' ? 'Viewer ready.' : ''}</span>
    {#if status === 'ready' || (mountWhileLoading && status === 'loading')}
        {@render children?.()}
    {/if}
    {#if status === 'failed'}
        <div class="error-overlay" role="alert">
            <section class="alert alert-error w-full max-w-lg @3xl:max-w-2xl @3xl:gap-6 @3xl:p-8 @3xl:text-lg" aria-labelledby={errorId}>
                <CircleX class="viewer-error-icon" aria-hidden="true" />
                <div class="wrap-anywhere">
                    <h2 id={errorId} class="font-bold @3xl:text-2xl">Unable to initialize viewer</h2>
                    <p>{error}</p>
                </div>
            </section>
        </div>
    {:else if status === 'waiting' || status === 'loading'}
        <div class="load-panel bg-base-200 text-base-content">
            {#if status === 'waiting'}
                <button type="button" class="btn btn-primary btn-xl gap-[0.5em]" onclick={activate}>
                    <Download size="1.25em" aria-hidden="true" /> Load data
                </button>
            {:else if downloads?.length}
                <DownloadPanel files={downloads}/>
            {:else}
                {#if poster}<img class="loading-poster" src={poster} alt="" />{/if}
                {#if loadingToolbar}
                    {@render loadingToolbar()}
                {:else}
                    <ViewerControls loading/>
                {/if}
            {/if}
        </div>
    {/if}
</div>
