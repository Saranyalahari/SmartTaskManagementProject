import { Routes } from '@angular/router';
import { Login } from './features/auth/login/login';
import { Register } from './features/auth/register/register';
import { Analytics } from './features/analytics/analytics';
import { Calendar } from './features/calendar/calendar';
import { Dashboard } from './features/dashboard/dashboard';
import { Kanban } from './features/kanban/kanban';
import { TaskForm } from './features/tasks/task-form/task-form';
import { TaskList } from './features/tasks/task-list/task-list';
import { Layout } from './core/layout/layout';
import { Settings } from './features/settings/settings';
import { ForgotPassword } from './features/auth/forgot-password/forgot-password';
import { authGuardGuard } from './core/guards/auth-guard-guard';

export const routes: Routes = [
  {
    path: '',
    redirectTo: 'login',
    pathMatch: 'full'
  },
  {
    path: 'login',
    component: Login
  },
  { 
    path: 'forgot-password', 
    component: ForgotPassword },
  {
    path: 'register',
    component: Register
  },
  {
    path: '',
    component: Layout,
    canActivate: [authGuardGuard],
    children: [
      { path: 'dashboard', component: Dashboard },
      { path: 'calendar', component: Calendar },
      { path: 'kanban', component: Kanban },
      { path: 'taskForm', component: TaskForm },
      { path: 'taskList', component: TaskList },
      { path: 'analytics', component: Analytics },
      { path: 'settings', component: Settings }
    ]
  },
  {
    path: '**',
    redirectTo: 'login'
  }
];
