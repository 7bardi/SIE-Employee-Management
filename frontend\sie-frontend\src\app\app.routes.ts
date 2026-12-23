import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';
import { guestGuard } from './core/guards/guest.guard';
import { roleGuard } from './core/guards/role.guard';

export const routes: Routes = [
  {
    path: 'login',
    title: 'auth.signIn',
    canActivate: [guestGuard],
    loadComponent: () => import('./features/auth/login/login-page.component').then((m) => m.LoginPageComponent)
  },
  {
    path: 'app',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./layouts/main-layout/main-layout.component').then((m) => m.MainLayoutComponent),
    children: [
      {
        path: '',
        pathMatch: 'full',
        redirectTo: 'dashboard'
      },
      {
        path: 'dashboard',
        title: 'nav.dashboard',
        loadComponent: () => import('./features/dashboard/dashboard-page.component').then((m) => m.DashboardPageComponent)
      },
      {
        path: 'employees',
        title: 'employees.title',
        canActivate: [roleGuard('Admin')],
        loadComponent: () =>
          import('./features/employees/list/employee-list-page.component').then((m) => m.EmployeeListPageComponent)
      },
      {
        path: 'employees/new',
        title: 'employees.newTitle',
        canActivate: [roleGuard('Admin')],
        loadComponent: () =>
          import('./features/employees/form/employee-form-page.component').then((m) => m.EmployeeFormPageComponent)
      },
      {
        path: 'employees/:id/edit',
        title: 'employees.editTitle',
        canActivate: [roleGuard('Admin')],
        loadComponent: () =>
          import('./features/employees/form/employee-form-page.component').then((m) => m.EmployeeFormPageComponent)
      },
      {
        path: 'people/:id',
        title: 'employees.detailTitle',
        canActivate: [roleGuard('Admin', 'Manager')],
        loadComponent: () =>
          import('./features/employees/detail/employee-detail-page.component').then(
            (m) => m.EmployeeDetailPageComponent
          )
      },
      {
        path: 'departments',
        title: 'departments.title',
        canActivate: [roleGuard('Admin')],
        loadComponent: () =>
          import('./features/departments/departments-page.component').then((m) => m.DepartmentsPageComponent)
      },
      {
        path: 'team',
        title: 'team.title',
        canActivate: [roleGuard('Manager')],
        loadComponent: () => import('./features/team/team-page.component').then((m) => m.TeamPageComponent)
      },
      {
        path: 'tasks',
        title: 'tasks.title',
        canActivate: [roleGuard('Admin', 'Manager')],
        loadComponent: () =>
          import('./features/tasks/list/task-list-page.component').then((m) => m.TaskListPageComponent)
      },
      {
        path: 'tasks/new',
        title: 'tasks.createTitle',
        canActivate: [roleGuard('Admin', 'Manager')],
        loadComponent: () =>
          import('./features/tasks/form/task-form-page.component').then((m) => m.TaskFormPageComponent)
      },
      {
        path: 'tasks/:id/edit',
        title: 'tasks.editTitle',
        canActivate: [roleGuard('Admin', 'Manager')],
        loadComponent: () =>
          import('./features/tasks/form/task-form-page.component').then((m) => m.TaskFormPageComponent)
      },
      {
        path: 'tasks/:id',
        title: 'tasks.detailsTitle',
        canActivate: [roleGuard('Admin', 'Manager')],
        loadComponent: () =>
          import('./features/tasks/detail/task-detail-page.component').then((m) => m.TaskDetailPageComponent)
      },
      {
        path: 'my-tasks',
        title: 'myTasks.title',
        canActivate: [roleGuard('Employee')],
        loadComponent: () =>
          import('./features/my-tasks/my-tasks-page.component').then((m) => m.MyTasksPageComponent)
      },
      {
        path: 'onboarding',
        title: 'onboarding.title',
        canActivate: [roleGuard('Admin', 'Manager')],
        loadComponent: () =>
          import('./features/onboarding/onboarding-page.component').then((m) => m.OnboardingPageComponent)
      },
      {
        path: 'onboarding/employees/:id',
        title: 'onboarding.manageTitle',
        canActivate: [roleGuard('Admin', 'Manager')],
        loadComponent: () =>
          import('./features/onboarding/onboarding-manage-page.component').then(
            (m) => m.OnboardingManagePageComponent
          )
      },
      {
        path: 'my-onboarding',
        title: 'onboarding.employeeTitle',
        canActivate: [roleGuard('Employee')],
        loadComponent: () =>
          import('./features/my-onboarding/my-onboarding-page.component').then(
            (m) => m.MyOnboardingPageComponent
          )
      },
      {
        path: 'profile',
        title: 'profile.title',
        loadComponent: () =>
          import('./features/profile/profile-page.component').then((m) => m.ProfilePageComponent)
      }
    ]
  },
  {
    path: 'forbidden',
    title: 'errors.forbiddenTitle',
    loadComponent: () => import('./features/errors/forbidden.component').then((m) => m.ForbiddenComponent)
  },
  {
    path: '',
    pathMatch: 'full',
    redirectTo: 'app/dashboard'
  },
  {
    path: '**',
    title: 'errors.notFoundTitle',
    loadComponent: () => import('./features/errors/not-found.component').then((m) => m.NotFoundComponent)
  }
];