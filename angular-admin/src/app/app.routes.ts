import { Routes } from '@angular/router';

import { Dashboard } from './components/dashboard/dashboard';
import { ListaMedicos } from './components/medicos/lista-medicos/lista-medicos';
import { FormularioMedico } from './components/medicos/formulario-medico/formulario-medico';
import { DetalleMedico } from './components/medicos/detalle-medico/detalle-medico';
import { ListaCitas } from './components/citas/lista-citas/lista-citas';
import { Login } from './components/login/login';
import { authGuard } from './guards/auth.guard';

export const routes: Routes = [
  { path: 'login', component: Login },

  {
    path: '',
    component: Dashboard,
    pathMatch: 'full',
    canActivate: [authGuard]
  },
  {
    path: 'medicos',
    component: ListaMedicos,
    canActivate: [authGuard]
  },
  {
    path: 'medicos/nuevo',
    component: FormularioMedico,
    canActivate: [authGuard]
  },
  {
    path: 'medicos/:id/editar',
    component: FormularioMedico,
    canActivate: [authGuard]
  },
  {
    path: 'medicos/:id',
    component: DetalleMedico,
    canActivate: [authGuard]
  },
  {
    path: 'citas',
    component: ListaCitas,
    canActivate: [authGuard]
  },

  { path: '**', redirectTo: 'login' }
];
