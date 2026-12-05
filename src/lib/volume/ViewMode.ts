import {ViewTypes} from "@kitware/vtk.js/Widgets/Core/WidgetManager/Constants";

export const ViewMode = {
    AXIAL: {
        label: "Axial",
        viewType: ViewTypes.XY_PLANE,
    },
    CORONAL: {
        label: "Coronal",
        viewType: ViewTypes.XZ_PLANE,
    },
    SAGITTAL: {
        label: "Sagittal",
        viewType: ViewTypes.YZ_PLANE,
    },
    THREE_D: {
        label: "3D",
    }
} as const

export type ViewMode = (typeof ViewMode)[keyof typeof ViewMode]
export type SliceMode = Exclude<ViewMode, typeof ViewMode.THREE_D>
