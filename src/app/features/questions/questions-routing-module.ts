import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { QuestionList } from './pages/question-list/question-list';
import { QuestionDetail } from './pages/question-detail/question-detail';
import { Gabarito } from './pages/gabarito/gabarito';
import { CORES } from '../../core/seo/questao-seo';


const routes: Routes = [
  {
    path: '', // Caminho vazio significa: "é a raiz deste módulo" (/questoes)
    component: QuestionList
  },
  // Gabarito de cada cor: /questoes/enem/2026/gabarito-prova-amarela. Sem cor: /questoes/oab/10-exame/gabarito
  ...CORES.map((cor) => ({
    path: `:instituicao/:ano/gabarito${cor === 'unica' ? '' : `-prova-${cor}`}`,
    component: Gabarito,
    data: { cor, tituloProprio: true }
  })),
  // /questoes/enem/2026/questao-30-prova-azul
  { path: ':instituicao/:ano/:nome', component: QuestionDetail, data: { tituloProprio: true } },
  // Endereço antigo, com o código da questão
  { path: ':id', component: QuestionDetail, data: { tituloProprio: true } }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class QuestionsRoutingModule { }