import { Component, OnInit, inject } from '@angular/core';
import { ViewportScroller } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { Auth } from '../../../../core/services/auth';
import { QuestionService } from '../../../questions/services/questionService';
import { TrilhaCaminho } from '../../../trilhas/components/trilha-caminho/trilha-caminho';
import { TRILHAS } from '../../../trilhas/trilhas-info';

@Component({
  selector: 'app-home',
  imports: [RouterModule, TrilhaCaminho],
  templateUrl: './home.html',
  styleUrl: './home.css',
})
export class Home implements OnInit {
  private router = inject(Router);
  private questionService = inject(QuestionService);
  private scroller = inject(ViewportScroller);

  readonly logado = inject(Auth).isLoggedIn();
  readonly trilhas = TRILHAS;
  // Depois que a 1ª fase do 48º Exame começa, a faixa passa para o texto sem data
  readonly antesDoExame = Date.now() < Date.parse('2027-01-10T13:00:00-03:00');

  readonly recursos = [
    {
      titulo: 'Saiba o que estudar hoje',
      texto: 'Informe a data da prova. O StudyHub divide os temas pelos dias que faltam e mostra a sua lista de cada dia.',
      imagem: 'telas/plano', celular: { largura: 680, altura: 1118 }, largura: 1160, altura: 437,
      alt: 'Plano de hoje da OAB, com 3 temas para estudar e 45 dias para a prova'
    },
    {
      titulo: 'Lembre do que já estudou',
      texto: 'São mais de 1.300 flashcards prontos. O que você esquece volta logo; o que você lembra demora mais a voltar.',
      imagem: 'telas/flashcard', celular: { largura: 780, altura: 782 }, largura: 1160, altura: 624,
      alt: 'Flashcard de Direito com a resposta aberta e os botões Não lembrei, Foi difícil e Lembrei'
    },
    {
      titulo: 'Treine no formato da prova',
      texto: 'Faça simulados com o tempo da OAB e do ENEM. No fim, veja os acertos por matéria e os temas para reforçar.',
      imagem: 'telas/simulado', celular: { largura: 780, altura: 1280 }, largura: 1160, altura: 852,
      alt: 'Resultado de um simulado da OAB, com o total de acertos e o desempenho por matéria'
    }
  ];

  ngOnInit(): void {
    this.scroller.scrollToPosition([0, 0]);
    this.questionService.cachedFilters = null;
    this.questionService.cachedPage = 0;
    this.questionService.cachedScroll = 0;
    this.questionService.lastResponse = null;
  }

  buscarQuestoes(termo: string, event: Event): void {
    event.preventDefault();
    const termoLimpo = termo.trim();
    this.router.navigate(['/questoes'], { queryParams: termoLimpo ? { termo: termoLimpo } : {} });
  }
}
