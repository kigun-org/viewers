export type ToolbarAction = {
    name: string;
    primary?: boolean;
    hidden?: boolean;
    active?: boolean;
    disabled?: boolean;
    onclick: () => Promise<boolean>;
    icon: string;
}