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
    id: string,
    body?: {
        value?: string
    }
}
