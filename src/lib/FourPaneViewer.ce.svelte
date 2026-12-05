<svelte:options customElement={{ tag: 'four-pane-viewer', shadow: 'open', props: {
    autoload: {type: 'Boolean'}, resources: {type: 'Array'},
} }} />

<script lang="ts">
    import ViewerData from './four-pane/ViewerData.svelte';
    import ReadyViewer from './four-pane/ReadyViewer.svelte';
    import type { PreviewResource } from './four-pane/previewResource';

    let { resources = [], autoload = false, layout = 'four', error = '', label = 'Four-pane viewer', capture }: {
        resources?: PreviewResource[];
        autoload?: boolean;
        layout?: string;
        error?: string;
        label?: string;
        capture?: () => Promise<void>;
    } = $props();
    let files = $derived(resources?.filter(resource => resource?.url?.trim()) ?? []);
</script>

{#key files}
    <ViewerData resources={files} {autoload} {error} {label}>
        {#snippet children(loaded)}
            <ReadyViewer resources={loaded} {layout} {capture}/>
        {/snippet}
    </ViewerData>
{/key}
