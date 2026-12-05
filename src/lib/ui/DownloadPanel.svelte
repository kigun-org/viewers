<script lang="ts">
    import Download from '@lucide/svelte/icons/download';
    import type {DownloadProgress, ResourceDownload} from '../download';

    let {files}: {files: readonly ResourceDownload[]} = $props();
    const number = new Intl.NumberFormat('en', {maximumFractionDigits: 0});
    const units = [{size: 1e9, label: 'GB'}, {size: 1e6, label: 'MB'}, {size: 1e3, label: 'kB'}];

    function filename(file: ResourceDownload) {
        let lastSegment = '';
        try {
            const url = new URL(file.url, document.baseURI);
            if (url.protocol !== 'blob:' && url.protocol !== 'data:') {
                lastSegment = url.pathname.split('/').pop() ?? '';
            }
            return decodeURIComponent(lastSegment) || file.name || 'Resource';
        } catch {
            return lastSegment || file.name || 'Resource';
        }
    }

    function byteCount({loaded, total, complete}: DownloadProgress) {
        const length = complete ? loaded : total;
        if (length === undefined) return;
        const {size, label} = units.find(unit => length >= unit.size) ?? {size: 1, label: 'B'};
        const amount = number.format(loaded / size);
        return complete ? `${amount} ${label}` : `${amount}/${number.format(length / size)} ${label}`;
    }
</script>

<div class="grid w-[min(40rem,90%)] min-w-0 gap-4">
    <div role="status" class="mb-4 flex items-center justify-self-center gap-3 text-2xl font-semibold @lg:text-3xl">
        <Download size="1.4em" aria-hidden="true" />
        <h2>Downloading</h2>
    </div>
    {#each files as file}
        {@const name = filename(file)}
        {@const progress = file.progress}
        {@const percent = progress?.complete ? 100 : progress?.total ? Math.floor(progress.loaded * 100 / progress.total) : undefined}
        {@const bytes = progress && byteCount(progress)}
        {@const valueText = percent === undefined ? undefined : `${percent}%, ${bytes}`}
        <div class="grid min-w-0 gap-1">
            <div class="flex min-w-0 items-baseline gap-2">
                <span class="min-w-0 flex-1 truncate" title={name}>{name}</span>
                {#if bytes}<small class="shrink-0 font-mono text-xs text-base-content/70">{bytes}</small>{/if}
                {#if percent !== undefined}<span class="w-[4ch] shrink-0 text-right font-mono">{percent}%</span>{/if}
            </div>
            {#if progress?.complete || percent === undefined}
                <progress class="progress progress-primary w-full" aria-label={name} aria-valuetext={valueText}></progress>
            {:else}
                <progress class="progress progress-primary w-full" aria-label={name} max="100" value={percent}
                          aria-valuetext={valueText}></progress>
            {/if}
        </div>
    {/each}
</div>
