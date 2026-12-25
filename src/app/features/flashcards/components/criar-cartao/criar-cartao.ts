import { Component, Input, OnChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Questao } from '../../../../core/models/Question';
import { SalvarFlashcard } from '../../services/flashcard-service';
import { FlashcardForm } from '../flashcard-form/flashcard-form';

/** Oferece transformar uma questão errada em cartão, com frente e verso sugeridos. */
@Component({
  selector: 'app-criar-cartao',
  standalone: true,
  imports: [CommonModule, FlashcardForm],
  template: `
    @if (criado) {
      <p class="mb-0" role="status">Cartão criado. Ele está em Flashcards, junto com os da matéria.</p>
    } @else if (aberto) {
      <h3 class="h5 fw-bold">Novo cartão</h3>
      <p class="text-muted">Deixe a pergunta curta. Cartões bons cobram uma coisa só.</p>
      <app-flashcard-form [inicial]="sugestao" [temaFixo]="true" (salvo)="criado = true" (cancelado)="aberto = false" />
    } @else {
      <button type="button" class="btn btn-light border rounded-pill px-4" (click)="aberto = true">Criar cartão desta questão</button>
    }
  `,
  styles: `:host { display: block; margin-top: 1rem; }`
})
export class CriarCartao implements OnChanges {
  @Input({ required: true }) questao!: Questao;
  @Input({ required: true }) trilha!: string;
  @Input({ required: true }) disciplina!: string;
  @Input({ required: true }) tema!: string;

  aberto = false;
  criado = false;
  sugestao: Partial<SalvarFlashcard> = {};

  ngOnChanges(): void {
    this.aberto = false;
    this.criado = false;
    this.sugestao = {
      trilha: this.trilha,
      disciplina: this.disciplina,
      tema: this.tema,
      questaoId: this.questao.id,
      frente: this.sugerirFrente(),
      verso: (this.questao.alternativas[Number(this.questao.resposta)] ?? '').replace(/^[A-Z]\)\s*/, '')
    };
  }

  /** O enunciado inteiro é longo demais: usa o último parágrafo, onde costuma ficar a pergunta. */
  private sugerirFrente(): string {
    const paragrafos = this.questao.enunciado
      .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
      .replace(/[*_#]/g, '')
      .split(/\n+/)
      .map((p) => p.trim())
      .filter(Boolean);
    return (paragrafos.at(-1) ?? '').slice(0, 400);
  }
}
