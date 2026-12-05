<script lang="ts">
    import { mount, unmount } from 'svelte';
    import ViewerFrame, { type FrameProps } from './ViewerFrame.svelte';

    let props: FrameProps = $props();

    function attachFrame(host: HTMLElement) {
        const target = host.shadowRoot ?? host.attachShadow({ mode: 'open' });
        const frame = mount(ViewerFrame, { target, props });
        return () => { void unmount(frame); };
    }
</script>

<div class="viewer-host" {@attach attachFrame}></div>
