import { Component, HostListener, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { buscarTrilhaInfo } from '../../../trilhas/trilhas-info';
import { Avaliacao, FiltroEstudo, Flashcard, FlashcardService } from '../../services/flashcard-service';

/** Sessão de estudo: mostra um cartão por vez e repete, no fim da fila, os que o aluno não lembrou. */
@Component({
  selector: 'app-flashcards-estudo',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './flashcards-estudo.html',
  styleUrls: ['../../../trilhas/trilhas.css', './flashcards-estudo.css']
})
export class FlashcardsEstudo implements OnInit {
  private route = inject(ActivatedRoute);
  private flashcardService = inject(FlashcardService);

  readonly filtro: FiltroEstudo = this.lerFiltro();
  fila: Flashcard[] = [];
  total = 0;
  proximaRevisao: string | null = null;
  virado = false;

  carregando = true;
  erro = false;
  respondendo = false;
  erroAoResponder = false;
  limite = false;

  ngOnInit(): void {
    this.carregar();
  }

  carregar(): void {
    this.carregando = true;
    this.erro = false;
    this.virado = false;
    this.flashcardService.getEstudo(this.filtro).subscribe({
      next: (estudo) => {
        this.fila = estudo.cartoes;
        this.total = estudo.cartoes.length;
        this.proximaRevisao = estudo.proximaRevisao;
        this.carregando = false;
      },
      error: () => {
        this.erro = true;
        this.carregando = false;
      }
    });
  }

  get cartao(): Flashcard | undefined {
    return this.fila[0];
  }

  /** Cartões que já saíram da fila. */
  get feitos(): number {
    return this.total - this.fila.length;
  }

  get cor(): string | undefined {
    return buscarTrilhaInfo(this.cartao?.trilha ?? this.filtro.trilha ?? null)?.cor;
  }

  responder(avaliacao: Avaliacao): void {
    const cartao = this.cartao;
    if (!cartao || !this.virado || this.respondendo) return;

    this.respondendo = true;
    this.erroAoResponder = false;
    this.flashcardService.responder(cartao.id, avaliacao).subscribe({
      next: () => {
        this.fila.shift();
        if (avaliacao === 'NAO_LEMBREI') this.fila.push(cartao);
        this.virado = false;
        this.respondendo = false;
      },
      error: (err) => {
        this.respondendo = false;
        if (err.status === 429) this.limite = true;
        else this.erroAoResponder = true;
      }
    });
  }

  /** Atalhos: espaço vira o cartão; 1, 2 e 3 avaliam. */
  @HostListener('document:keydown', ['$event'])
  teclar(evento: KeyboardEvent): void {
    if (!this.cartao || this.limite || evento.ctrlKey || evento.metaKey || evento.altKey) return;
    // Em um botão focado, o espaço já aciona o próprio botão
    if (evento.key === ' ' && !(evento.target as HTMLElement).closest('button, a')) {
      evento.preventDefault();
      this.virado = true;
    }
    const avaliacao = ({ '1': 'NAO_LEMBREI', '2': 'DIFICIL', '3': 'LEMBREI' } as const)[evento.key as '1' | '2' | '3'];
    if (avaliacao) this.responder(avaliacao);
  }

  private lerFiltro(): FiltroEstudo {
    const params = this.route.snapshot.queryParamMap;
    const filtro: FiltroEstudo = {};
    for (const campo of ['trilha', 'disciplina', 'tema'] as const) {
      const valor = params.get(campo);
      if (valor) filtro[campo] = valor;
    }
    return filtro;
  }
}
