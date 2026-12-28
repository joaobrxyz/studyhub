import { Component, OnInit, inject } from '@angular/core';
import { CommonModule, ViewportScroller } from '@angular/common';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { Auth } from '../../../../core/services/auth';
import { Medicao } from '../../../../core/services/medicao';
import { Questao } from '../../../../core/models/Question';
import { Flashcard } from '../../../flashcards/services/flashcard-service';
import { QuestionCard } from '../../../questions/components/question-card/question-card';
import { TrilhaService } from '../../services/trilha-service';
import { buscarTrilhaInfo } from '../../trilhas-info';

/** Amostra de uma trilha para quem não tem conta: 5 questões e 5 flashcards. */
@Component({
  selector: 'app-experimentar',
  standalone: true,
  imports: [CommonModule, RouterModule, QuestionCard],
  templateUrl: './experimentar.html',
  styleUrls: ['../../trilhas.css', '../../questoes.css', './experimentar.css']
})
export class Experimentar implements OnInit {
  private router = inject(Router);
  private trilhaService = inject(TrilhaService);
  private scroller = inject(ViewportScroller);
  private medicao = inject(Medicao);
  private logado = inject(Auth).isLoggedIn();

  readonly slug = inject(ActivatedRoute).snapshot.paramMap.get('slug')!;
  readonly info = buscarTrilhaInfo(this.slug);

  modo: 'questoes' | 'cartoes' = 'questoes';
  questoes: Questao[] = [];
  cartoes: Flashcard[] = [];
  carregando = true;
  erro = false;

  /** Posição em cada modo; igual ao total quando terminou. */
  indice = { questoes: 0, cartoes: 0 };
  resultados: Record<string, boolean> = {};
  alternativaSelecionada: string | null = null;
  mostrarResultado = false;
  virado = false;

  ngOnInit(): void {
    if (!this.info || this.logado) {
      this.router.navigate(this.info ? ['/trilhas', this.slug] : ['/trilhas'], { replaceUrl: true });
      return;
    }
    this.scroller.scrollToPosition([0, 0]);
    this.carregar();
  }

  carregar(): void {
    this.carregando = true;
    this.erro = false;
    this.trilhaService.getDemonstracao(this.slug).subscribe({
      next: ({ questoes, cartoes }) => {
        this.questoes = questoes;
        this.cartoes = cartoes;
        if (questoes.length === 0) this.modo = 'cartoes';
        this.carregando = false;
      },
      error: () => {
        this.erro = true;
        this.carregando = false;
      }
    });
  }

  get total(): number {
    return this[this.modo].length;
  }

  get posicao(): number {
    return this.indice[this.modo];
  }

  get terminou(): boolean {
    return this.posicao >= this.total;
  }

  get acertos(): number {
    return this.questoes.filter((q) => this.resultados[q.id]).length;
  }

  // O QuestionCard guarda a resposta do visitante; aqui só atualizamos a tela
  responder(): void {
    const questao = this.questoes[this.posicao];
    this.mostrarResultado = true;
    this.resultados[questao.id] = this.alternativaSelecionada === questao.resposta;
    if (this.posicao === 0) this.medicao.evento('amostra_inicio', { trilha: this.slug });
    if (this.posicao === this.total - 1) this.medicao.evento('amostra_fim', { trilha: this.slug, acertos: this.acertos });
  }

  avancar(): void {
    this.indice[this.modo]++;
    this.alternativaSelecionada = null;
    this.mostrarResultado = false;
    this.virado = false;
    this.scroller.scrollToPosition([0, 0]);
  }

  trocar(modo: 'questoes' | 'cartoes'): void {
    this.modo = modo;
    this.virado = false;
  }
}
