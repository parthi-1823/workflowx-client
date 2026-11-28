import { Routes } from '@angular/router';

export const PROJECT_ROUTES: Routes = [

  {
    path: '',
    loadComponent: () =>
      import('./pages/project-list/project-list')
        .then(m => m.ProjectList)
  },

  {
    path: 'create',
    loadComponent: () =>
      import('./project-form/project-form')
        .then(m => m.ProjectForm)
  },
  {
    path : ':id/tasks/create',
    loadComponent : () =>
      import('./project-task-form/project-task-form').then(m => m.ProjectTaskForm)
  },
  {
    path : ':id/tasks/:taskId/edit',
    loadComponent : () =>
      import('./project-task-form/project-task-form').then(m => m.ProjectTaskForm)
  },
  {
    path : ':id/tasks/:taskId',
    loadComponent : () =>
      import('./project-task-details/project-task-details').then(m => m.ProjectTaskDetails)
  },
    {
    path: ':id/board',
    loadComponent: () =>
      import('./pages/project-task-board/project-task-board')
        .then(m => m.ProjectTaskBoard)
  },
  {
    path:':id',
    loadComponent: () =>
      import('./project-details/project-details').then
    (m => m.ProjectDetails)
  }

];