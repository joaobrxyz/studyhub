import { Component, EventEmitter, Input, OnInit, Output, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { TrilhaService } from '../../../trilhas/services/trilha-service';
import { TRILHAS } from '../../../trilhas/trilhas-info';
import { Flashcard, FlashcardService, SalvarFlashcard } from '../../services/flashcard-service';

interface Opcao {
  slug: string;
  titulo: string;
}

/** Cria ou edita um cartão. Com "temaFixo", não pergunta a que tema ele pertence. */
@Component({
  selector: 'app-flashcard-form',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './flashcard-form.html',
  styleUrl: './flashcard-form.css'
})
export class FlashcardForm implements OnInit {
  @Input() inicial: Partial<Flashcard & SalvarFlashcard> = {};
  @Input() temaFixo = false;
  @Output() salvo = new EventEmitter<Flashcard>();
  @Output() cancelado = new EventEmitter<void>();

  private flashcardService = inject(FlashcardService);
  private trilhaService = inject(TrilhaService);

  // Mais de um formulário pode estar aberto na mesma página
  private static total = 0;
  readonly uid = `cartao-${++FlashcardForm.total}`;

  readonly trilhas = TRILHAS;
  disciplinas: Opcao[] = [];
  temas: Opcao[] = [];

  dados: SalvarFlashcard = { trilha: '', disciplina: '', tema: '', frente: '', verso: '', fonte: '' };
  salvando = false;
  erro = '';
  limite = false;

  ngOnInit(): void {
    const { trilha = '', disciplina = '', tema = '', frente = '', verso = '', fonte = '', questaoId } = this.inicial;
    this.dados = { trilha, disciplina, tema, frente, verso, fonte, questaoId };
    if (!this.temaFixo) {
      if (trilha) this.carregarDisciplinas();
      if (disciplina) this.carregarTemas();
    }
  }

  mudarTrilha(): void {
    this.dados.disciplina = '';
    this.dados.tema = '';
    this.disciplinas = [];
    this.temas = [];
    if (this.dados.trilha) this.carregarDisciplinas();
  }

  mudarDisciplina(): void {
    this.dados.tema = '';
    this.temas = [];
    if (this.dados.disciplina) this.carregarTemas();
  }

  get completo(): boolean {
    const { trilha, disciplina, tema, frente, verso } = this.dados;
    return !!(trilha && disciplina && tema && frente.trim() && verso.trim());
  }

  salvar(): void {
    this.salvando = true;
    this.erro = '';
    this.limite = false;
    this.flashcardService.salvar(this.dados, this.inicial.id).subscribe({
      next: (cartao) => {
        this.salvando = false;
        this.salvo.emit(cartao);
      },
      error: (err) => {
        this.salvando = false;
        this.limite = err.status === 429;
        this.erro = err.error?.error ?? 'Não foi possível salvar o cartão. Tente de novo.';
      }
    });
  }

  private carregarDisciplinas(): void {
    this.trilhaService.getTrilha(this.dados.trilha).subscribe({
      next: (t) => (this.disciplinas = t.disciplinas),
      error: () => (this.erro = 'Não foi possível carregar as matérias. Escolha a trilha de novo.')
    });
  }

  private carregarTemas(): void {
    this.trilhaService.getDisciplina(this.dados.trilha, this.dados.disciplina).subscribe({
      next: (d) => (this.temas = d.temas),
      error: () => (this.erro = 'Não foi possível carregar os temas. Escolha a matéria de novo.')
    });
  }
}
