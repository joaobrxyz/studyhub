import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { TRILHAS_COM_SIMULADO, TrilhaInfo } from '../../../trilhas/trilhas-info';
import { FlashcardService, MateriaFlashcards, ResumoFlashcards } from '../../services/flashcard-service';

interface TrilhaFlashcards {
  info: TrilhaInfo;
  materias: MateriaFlashcards[];
}

@Component({
  selector: 'app-flashcards-inicio',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './flashcards-inicio.html',
  styleUrls: ['../../../trilhas/trilhas.css', './flashcards-inicio.css']
})
export class FlashcardsInicio implements OnInit {
  private flashcardService = inject(FlashcardService);

  resumo: ResumoFlashcards | null = null;
  trilhas: TrilhaFlashcards[] = [];
  /** Trilha com as matérias à mostra. */
  atual?: TrilhaFlashcards;
  erro = false;

  ngOnInit(): void {
    this.carregar();
  }

  carregar(): void {
    this.erro = false;
    this.flashcardService.getResumo().subscribe({
      next: (resumo) => {
        this.resumo = resumo;
        this.trilhas = TRILHAS_COM_SIMULADO
          .map((info) => ({ info, materias: resumo.materias.filter((m) => m.trilha === info.slug) }))
          .filter((t) => t.materias.length > 0);
        // Abre na trilha que o aluno já estuda
        this.atual = this.trilhas.find((t) => t.materias.some((m) => m.paraHoje > 0))
          ?? this.trilhas.find((t) => t.materias.some((m) => m.novos < m.total)) ?? this.trilhas[0];
      },
      error: () => (this.erro = true)
    });
  }

  /** Cerca de 20 segundos por cartão. */
  get minutos(): number {
    return Math.max(1, Math.round((this.resumo?.paraHoje ?? 0) / 3));
  }
}
