import type vtkImageReslice from '@kitware/vtk.js/Imaging/Core/ImageReslice'
import type vtkImageSlice from '@kitware/vtk.js/Rendering/Core/ImageSlice'
import type vtkRenderer from '@kitware/vtk.js/Rendering/Core/Renderer'
import type vtkRenderWindow from '@kitware/vtk.js/Rendering/Core/RenderWindow'
import type vtkRenderWindowInteractor from '@kitware/vtk.js/Rendering/Core/RenderWindowInteractor'
import type {vtkResliceCursorWidgetState} from '@kitware/vtk.js/Widgets/Widgets3D/ResliceCursorWidget'
import type {vtkResliceCursorWidgetDefaultInstance, ResliceCursorLineHandleState} from '@kitware/vtk.js/Widgets/Widgets3D/ResliceCursorWidget/behavior'
import type {PlaneViewType, PlaneName} from '@kitware/vtk.js/Widgets/Widgets3D/ResliceCursorWidget/Constants'
import type {vtkColor3MixinState} from '@kitware/vtk.js/Widgets/Core/StateBuilder/color3Mixin'
import type {vtkVisibleMixinState} from '@kitware/vtk.js/Widgets/Core/StateBuilder/visibleMixin'
import type {vtkScale1MixinState} from '@kitware/vtk.js/Widgets/Core/StateBuilder/scale1Mixin'

export type SliceView = {
    viewType: PlaneViewType
    reslice: vtkImageReslice
    resliceActor: vtkImageSlice
    renderer: vtkRenderer
    renderWindow: vtkRenderWindow
    interactor: vtkRenderWindowInteractor
    widgetInstance: vtkResliceCursorWidgetDefaultInstance
    slider: {min: number, max: number, value: number}
}

// vtk.js builds these handle types from mixins selected by the state's labels.
export function lineHandles(state: vtkResliceCursorWidgetState, plane?: PlaneName) {
    return state.getStatesWithLabel(plane ? 'lineIn' + plane : 'line') as ResliceCursorLineHandleState[]
}

export function sphereHandles(state: vtkResliceCursorWidgetState) {
    return state.getStatesWithLabel('sphere') as (vtkVisibleMixinState & vtkScale1MixinState)[]
}

export function colorHandles(state: vtkResliceCursorWidgetState, label: string) {
    return state.getStatesWithLabel(label) as vtkColor3MixinState[]
}
