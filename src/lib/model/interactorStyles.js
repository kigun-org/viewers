import vtkInteractorStyleTrackballCamera from "@kitware/vtk.js/Interaction/Style/InteractorStyleTrackballCamera";
import * as macro from "@kitware/vtk.js/macros";

function InteractorStyleTrackballNoHotkeys(publicAPI, model) {
    model.classHierarchy.push('InteractorStyleTrackballNoHotkeys');
    publicAPI.handleKeyPress = (_) => {
    }
}

function extendTrackball(publicAPI, model, initialValues = {}) {
    vtkInteractorStyleTrackballCamera.extend(publicAPI, model, initialValues);
    InteractorStyleTrackballNoHotkeys(publicAPI, model);
}

export const createTrackballNoHotkeysStyle = macro.newInstance(extendTrackball, 'InteractorStyleTrackballNoHotkeys');