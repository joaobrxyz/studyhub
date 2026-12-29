import { DESCRICAO_DO_GABARITO_OAB, TITULO_DO_GABARITO_OAB } from './core/seo/gabarito-oab';
import { ActivatedRouteSnapshot, Routes } from '@angular/router';
import { authGuard } from './core/guards/auth-guard';
import { premiumGuard } from './core/guards/premium-guard';
import { NotFound } from './features/not-found/not-found';
import { SimuladoResponder } from './features/simulados/pages/simulado-responder/simulado-responder';
import { SimuladoEditar } from './features/simulados/pages/simulado-editar/simulado-editar';
import { ForgotPassword } from './features/auth/pages/forgot-password/forgot-password';
import { ResetPassword } from './features/auth/pages/reset-password/reset-password';
import { Dashboard } from './features/dashboard/dashboard';
import { PremiumPlan } from './features/premium/pages/premium-plan/premium-plan';
import { SimuladoSelection } from './features/simulados/pages/simulado-selection/simulado-selection';
import { SimuladosCreate } from './features/simulados/pages/simulado-create/simulados-create';
import { SimuladosBiblioteca } from './features/simulados/pages/simulados-biblioteca/simulados-biblioteca';
import { SimuladoDesempenho } from './features/simulados/pages/simulado-desempenho/simulado-desempenho';
import { buscarTrilhaInfo } from './features/trilhas/trilhas-info';

const infoDaRota = (rota: ActivatedRouteSnapshot) => buscarTrilhaInfo(rota.paramMap.get('slug'));
const tituloDaTrilha = (rota: ActivatedRouteSnapshot) => infoDaRota(rota)?.titulo ?? 'Trilha';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./features/home/pages/home/home').then( 
        (c) => c.Home
      ),
  },
  {
    path: 'auth',
    loadChildren: () =>
      import('./features/auth/auth-module').then((m) => m.AuthModule), 
  },

  {
    path: 'perfil',
    title: 'Perfil',
    loadChildren: () =>
      import('./features/profile/services/profile-module').
    then(m => m.ProfileModule),
    canActivate: [authGuard]
  },


  {
    path: 'gabarito-oab-48',
    title: TITULO_DO_GABARITO_OAB,
    data: { descricao: DESCRICAO_DO_GABARITO_OAB },
    loadComponent: () => import('./features/gabarito-oab/gabarito-oab').then((c) => c.GabaritoDaOab)
  },
  {
    path: 'provas',
    data: { tituloProprio: true },
    loadComponent: () => import('./features/provas/provas').then((c) => c.Provas),
  },
  {
    path: 'provas/:instituicao',
    data: { tituloProprio: true },
    loadComponent: () => import('./features/provas/provas').then((c) => c.Provas),
  },
  {
    path: 'questoes',
    title: 'Questões de provas com gabarito',
    data: { descricao: 'Busque questões da OAB, do ENEM e de concursos por matéria, banca e ano. Responda e veja o gabarito na hora, sem criar conta.' },
    loadChildren: () =>
      import('./features/questions/questions-module').then(
        (m) => m.QuestionsModule
      ),
  },
  {
    path: 'simulados',
    title: 'Simulados',
    loadChildren: () =>
      import('./features/simulados/simulados-module').then(
        (m) => m.SimuladosModule
      ),
    canActivate: [authGuard], 
  },
  {
    path: 'simulados/novo',
    component: SimuladoSelection,
    canActivate: [authGuard]
  },
  {
    path: 'simulados/gerar',
    component: SimuladosCreate,
    canActivate: [authGuard]
  },
  {
    path: 'simulados/publicos',
    component: SimuladosBiblioteca,
    canActivate: [authGuard]
  },
  {
    path: 'simulados/editar/:id',
    component: SimuladoEditar,
    canActivate: [authGuard]
  },
  {
    path: 'simulados/desempenho/:id',
    component: SimuladoDesempenho,
    canActivate: [premiumGuard]
  },
  {
    path: 'simulados/:id', 
    component: SimuladoResponder,
    canActivate: [authGuard] 
  },
  {
    path: 'trilhas',
    title: 'Trilhas de estudo',
    data: { descricao: 'Trilhas para OAB 1ª fase, ENEM, concursos e curso superior, com questões e flashcards separados por tema.' },
    loadComponent: () =>
      import('./features/trilhas/pages/trilhas-inicio/trilhas-inicio').then((c) => c.TrilhasInicio)
  },
  // Trilha retirada em dezembro de 2026
  { path: 'trilhas/jogos-digitais', redirectTo: '/trilhas' },
  {
    path: 'trilhas/curso-superior',
    title: 'Curso superior: matérias do semestre',
    data: { descricao: 'Escolha as matérias do semestre e a data de cada prova da faculdade e veja o que estudar em cada dia. Para Direito, Administração e cursos de TI. Grátis.' },
    loadComponent: () =>
      import('./features/trilhas/pages/curso-superior/curso-superior').then((c) => c.CursoSuperior)
  },
  {
    path: 'trilhas/:slug',
    title: tituloDaTrilha,
    loadComponent: () =>
      import('./features/trilhas/pages/trilha-resumo/trilha-resumo').then((c) => c.TrilhaResumo),
    canActivate: [authGuard]
  },
  {
    path: 'trilhas/:slug/calendario',
    title: (rota) => `Calendário: ${tituloDaTrilha(rota)}`,
    loadComponent: () =>
      import('./features/trilhas/pages/trilha-calendario/trilha-calendario').then((c) => c.TrilhaCalendario),
    canActivate: [authGuard]
  },
  {
    path: 'trilhas/:slug/revisao',
    title: tituloDaTrilha,
    loadComponent: () =>
      import('./features/trilhas/pages/trilha-estudo/trilha-estudo').then((c) => c.TrilhaEstudo),
    canActivate: [authGuard, premiumGuard]
  },
  {
    path: 'trilhas/:slug/simulado',
    title: tituloDaTrilha,
    loadComponent: () =>
      import('./features/trilhas/pages/trilha-simulado/trilha-simulado').then((c) => c.TrilhaSimulado),
    canActivate: [authGuard]
  },
  {
    path: 'trilhas/:slug/simulado/:id',
    title: tituloDaTrilha,
    loadComponent: () =>
      import('./features/trilhas/pages/trilha-prova/trilha-prova').then((c) => c.TrilhaProva),
    canActivate: [authGuard]
  },
  {
    path: 'trilhas/:slug/:disciplina',
    title: tituloDaTrilha,
    loadComponent: () =>
      import('./features/trilhas/pages/trilha-disciplina/trilha-disciplina').then((c) => c.TrilhaDisciplina),
    canActivate: [authGuard]
  },
  {
    path: 'trilhas/:slug/:disciplina/:tema',
    title: tituloDaTrilha,
    loadComponent: () =>
      import('./features/trilhas/pages/trilha-estudo/trilha-estudo').then((c) => c.TrilhaEstudo),
    canActivate: [authGuard]
  },
  {
    path: 'flashcards',
    title: 'Flashcards',
    loadComponent: () =>
      import('./features/flashcards/pages/flashcards-inicio/flashcards-inicio').then((c) => c.FlashcardsInicio),
    canActivate: [authGuard]
  },
  {
    path: 'flashcards/estudar',
    title: 'Estudar flashcards',
    loadComponent: () =>
      import('./features/flashcards/pages/flashcards-estudo/flashcards-estudo').then((c) => c.FlashcardsEstudo),
    canActivate: [authGuard]
  },
  {
    path: 'plano',
    title: 'Monte seu plano de estudos',
    data: { descricao: 'Escolha a prova e os dias em que você estuda e veja na hora o que estudar em cada dia, para a OAB, o ENEM e concursos. Grátis.' },
    loadComponent: () =>
      import('./features/trilhas/pages/monte-seu-plano/monte-seu-plano').then((c) => c.MonteSeuPlano)
  },
  {
    path: 'experimentar/:slug',
    title: (rota) => `${infoDaRota(rota)?.titulo ?? 'Trilha'}: questões e flashcards grátis`,
    resolve: {
      descricao: (rota: ActivatedRouteSnapshot) =>
        `Responda 5 questões e veja 5 flashcards de ${infoDaRota(rota)?.titulo ?? 'uma trilha'} agora, sem criar conta.`
    },
    loadComponent: () =>
      import('./features/trilhas/pages/experimentar/experimentar').then((c) => c.Experimentar)
  },
  {
    path: 'reportes',
    title: 'Avisos de erro',
    loadComponent: () => import('./features/reportes/reportes').then((c) => c.Reportes),
    canActivate: [authGuard]
  },
  {
    path: 'importar-questoes',
    title: 'Importar questões',
    loadComponent: () => import('./features/importar-questoes/importar-questoes').then((c) => c.ImportarQuestoes),
    canActivate: [authGuard]
  },
  {
    path: 'dashboard',
    title: 'Dashboard',
    component: Dashboard,
    canActivate: [authGuard]
  },
  {
    path: 'premium',
    title: 'Premium',
    component: PremiumPlan,
    canActivate: [authGuard]
  },
  {
    path: 'termos',
    title: 'Termos de Uso',
    data: { documento: 'termos' },
    loadComponent: () => import('./features/legal/legal').then((c) => c.Legal)
  },
  {
    path: 'privacidade',
    title: 'Política de Privacidade',
    data: { documento: 'privacidade' },
    loadComponent: () => import('./features/legal/legal').then((c) => c.Legal)
  },
  {
    path: 'cookies',
    title: 'Cookies',
    data: { documento: 'cookies' },
    loadComponent: () => import('./features/legal/legal').then((c) => c.Legal)
  },
  { path: 'auth/forgot-password', title: 'Recuperar senha', component: ForgotPassword },
  { path: 'auth/reset-password', title: 'Nova senha', component: ResetPassword },
  {
    path: '**',
    title: 'Página não encontrada',
    component: NotFound
  },

 
];