<script lang="ts">
    import type {Annotation} from "$lib/base/types.ts";

    let {
        annotation,
        loading = false,
        selected = false,
        user,
        mode,
        onEdit,
        onDelete,
    }: {
        annotation: Annotation,
        loading?: boolean,
        selected?: boolean,
        user?: number,
        mode?: "edit" | "interact",
        onEdit?: (annotation: Annotation) => void,
        onDelete?: (annotation: Annotation) => void,
    } = $props()
</script>

<div class={{
  "k-flex k-items-center k-gap-4": true,
  "k-border-s-8": true,
  "k-border-teal-300/60": !selected,
  "k-border-teal-300 k-bg-base-200": selected,
}}>
    <label class="k-grow k-truncate k-label k-justify-start k-gap-2 k-px-2">
        <input checked class="k-checkbox k-hidden" disabled={loading} type="checkbox"/>
        {#if annotation.body?.value}
            <span class={{
                "k-text-base-content k-truncate": true,
                "k-font-bold": selected
            }} title={annotation.body.value}>
                {annotation.body.value}
            </span>
        {:else}
            <span class={{
                "k-italic k-text-base-content/70": true,
                "k-font-bold": selected
            }}>
                Untitled
            </span>
        {/if}
    </label>
    {#if mode === "edit" || (mode === "interact" && user === annotation.creator?.id)}
        <div class="k-shrink-0">
            <button aria-label="Edit" class="k-btn k-btn-sm k-btn-outline k-btn-square k-btn-neutral"
                    disabled={loading} onclick={() => onEdit?.(annotation)}>
                <svg class="k-size-5" fill="none" stroke="currentColor" stroke-width="1.5"
                     viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                    <path d="m16.862 4.487 1.687-1.688a1.875 1.875 0 1 1 2.652 2.652L6.832 19.82a4.5 4.5 0 0 1-1.897 1.13l-2.685.8.8-2.685a4.5 4.5 0 0 1 1.13-1.897L16.863 4.487Zm0 0L19.5 7.125"
                          stroke-linecap="round"
                          stroke-linejoin="round"/>
                </svg>
            </button>
            <button aria-label="Delete" class="k-btn k-btn-sm k-btn-outline k-btn-square k-btn-error"
                    disabled={loading} onclick={() => onDelete?.(annotation)}>
                <svg class="k-size-5" fill="none" stroke="currentColor" stroke-width="1.5"
                     viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                    <path d="m14.74 9-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 0 1-2.244 2.077H8.084a2.25 2.25 0 0 1-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 0 0-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 0 1 3.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 0 0-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 0 0-7.5 0"
                          stroke-linecap="round"
                          stroke-linejoin="round"/>
                </svg>
            </button>
        </div>
    {/if}
</div>