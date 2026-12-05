export const emptyInputMessage = 'No files were provided.';

export function getSingleResource<R extends { type: string; url: string }>(
    resources: readonly R[] | undefined,
    type: R['type'],
): {resource: R; error?: undefined} | {resource?: undefined; error: string} {
    if (!resources?.length) return {error: emptyInputMessage};
    const [resource] = Array.isArray(resources) ? resources : [];
    if (resources.length !== 1 || resource?.type !== type || typeof resource.url !== 'string' || !resource.url.trim()) {
        return {error: `Provide exactly one ${type} resource with a URL.`};
    }
    return {resource};
}
