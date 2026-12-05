import type vtkGenericRenderWindow from '@kitware/vtk.js/Rendering/Misc/GenericRenderWindow'

export function observeRenderWindow(window: vtkGenericRenderWindow, container: HTMLElement) {
    function resize() {
        if (container.clientWidth && container.clientHeight) window.resize()
    }
    const observer = new ResizeObserver(resize)
    observer.observe(container)
    resize()
    return () => observer.disconnect()
}
