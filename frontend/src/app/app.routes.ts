import { Routes } from '@angular/router';
import { authGuard, rolGuard } from './core/guards';
import { ShellComponent } from './shared/shell.component';

export const routes: Routes = [
  { path: 'login', loadComponent: () => import('./pages/login.component').then(m => m.LoginComponent) },
  {
    path: '',
    component: ShellComponent,
    canActivate: [authGuard],
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
      { path: 'dashboard', loadComponent: () => import('./pages/dashboard.component').then(m => m.DashboardComponent) },
      { path: 'cursos', canActivate: [rolGuard('DOCENTE', 'ADMIN')], loadComponent: () => import('./pages/cursos.component').then(m => m.CursosComponent) },
      { path: 'cursos/:id', canActivate: [rolGuard('DOCENTE', 'ADMIN')], loadComponent: () => import('./pages/curso-detalle.component').then(m => m.CursoDetalleComponent) },
      { path: 'sesiones', canActivate: [rolGuard('DOCENTE', 'ADMIN')], loadComponent: () => import('./pages/sesiones.component').then(m => m.SesionesComponent) },
      { path: 'sesiones/:id', canActivate: [rolGuard('DOCENTE', 'ADMIN')], loadComponent: () => import('./pages/sesion-live.component').then(m => m.SesionLiveComponent) },
      { path: 'usuarios', canActivate: [rolGuard('ADMIN')], loadComponent: () => import('./pages/usuarios.component').then(m => m.UsuariosComponent) },
      { path: 'asistir', loadComponent: () => import('./pages/asistir.component').then(m => m.AsistirComponent) },
      { path: 'escanear', loadComponent: () => import('./pages/escanear.component').then(m => m.EscanearComponent) },
      { path: 'mis-asistencias', loadComponent: () => import('./pages/mis-asistencias.component').then(m => m.MisAsistenciasComponent) }
    ]
  },
  { path: '**', redirectTo: '' }
];
