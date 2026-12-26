import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { Login } from './pages/login/login';

const routes: Routes = [
  {
    path: 'login', // Acessado via: /auth/login
    title: 'Entrar',
    component: Login
  },
  {
    path: 'register', // Acessado via: /auth/register
    title: 'Criar conta grátis',
    data: { descricao: 'Crie sua conta grátis no StudyHub e monte um plano de estudo até o dia da sua prova.' },
    // component: RegisterComponent (se já tiver criado)
    loadComponent: () => import('./pages/register/register').then(m => m.Register)
  },
  {
    path: '', // Se o usuário acessar só "/auth"...
    redirectTo: 'login', // ...manda ele para "/auth/login"
    pathMatch: 'full'
  }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class AuthRoutingModule { }