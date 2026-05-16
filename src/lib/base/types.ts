export type ToolbarAction = {
    name: string;
    primary?: boolean;
    hidden?: boolean;
    active?: boolean;
    disabled?: boolean;
    onclick: () => void;
    icon: string;
}

export type Annotation = {
    id: `${string}-${string}-${string}-${string}-${string}`,

    // not required when creating new annotations (already present in request URL path)
    target?: number,

    motivation: 'identifying' | 'commenting',
    selector?: {},
    body?: {
        value?: string
    },

    creator?: {
        id: number,
        username: string,
    },
    created?: string,
    modified?: string,
}
