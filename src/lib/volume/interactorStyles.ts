import vtkInteractorStyleTrackballCamera from '@kitware/vtk.js/Interaction/Style/InteractorStyleTrackballCamera'
import {newInstance} from '@kitware/vtk.js/macros'

export const createTrackballNoHotkeysStyle: () => vtkInteractorStyleTrackballCamera = newInstance(
    (publicAPI, model, initialValues) => {
        vtkInteractorStyleTrackballCamera.extend(publicAPI, model, initialValues)
        // extend() installs vtkObject's class hierarchy on the model.
        const {classHierarchy} = model as {classHierarchy: string[]}
        classHierarchy.push('InteractorStyleTrackballNoHotkeys')
        Object.assign(publicAPI, {handleKeyPress() {}})
    },
    'InteractorStyleTrackballNoHotkeys',
)
