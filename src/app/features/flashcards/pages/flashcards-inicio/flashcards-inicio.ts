import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { take } from 'rxjs';
import Swal from 'sweetalert2';
import { UserService } from '../../../profile/services/user-service';
import { TRILHAS, TrilhaInfo } from '../../../trilhas/trilhas-info';
import { FlashcardForm } from '../../components/flashcard-form/flashcard-form';
import { Flashcard, FlashcardService, MateriaFlashcards, ResumoFlashcards } from '../../services/flashcard-service';

@Component({
  selector: 'app-flashcards-inicio',
  standalone: true,
  imports: [CommonModule, RouterModule, FlashcardForm],
  templateUrl: './flashcards-inicio.html',
  styleUrls: ['../../../trilhas/trilhas.css', './flashcards-inicio.css']
})
export class FlashcardsInicio implements OnInit {
  private flashcardService = inject(FlashcardService);
  private userService = inject(UserService);

  resumo: ResumoFlashcards | null = null;
  trilhas: { info: TrilhaInfo; materias: MateriaFlashcards[] }[] = [];
  proprios: Flashcard[] = [];
  admin = false;
  erro = false;

  criando = false;
  /** Id do cartão em edição. */
  editando: string | null = null;

  ngOnInit(): void {
    this.userService.getUsuarioLogado().pipe(take(1)).subscribe((u) => (this.admin = !!u.admin));
    this.carregar();
  }

  carregar(): void {
    this.erro = false;
    this.flashcardService.getResumo().subscribe({
      next: (resumo) => {
        this.resumo = resumo;
        this.trilhas = TRILHAS
          .map((info) => ({ info, materias: resumo.materias.filter((m) => m.trilha === info.slug) }))
          .filter((t) => t.materias.length > 0);
      },
      error: () => (this.erro = true)
    });
    this.flashcardService.listarProprios().subscribe({
      next: (cartoes) => (this.proprios = cartoes),
      error: () => (this.erro = true)
    });
  }

  /** Cerca de 20 segundos por cartão. */
  get minutos(): number {
    return Math.max(1, Math.round((this.resumo?.paraHoje ?? 0) / 3));
  }

  aoSalvar(): void {
    this.criando = false;
    this.editando = null;
    this.carregar();
  }

  excluir(cartao: Flashcard): void {
    Swal.fire({
      title: 'Excluir este cartão?',
      text: cartao.frente,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Excluir cartão',
      cancelButtonText: 'Manter',
      confirmButtonColor: '#b91c1c',
      reverseButtons: true
    }).then((r) => {
      if (!r.isConfirmed) return;
      this.flashcardService.excluir(cartao.id).subscribe({
        next: () => this.carregar(),
        error: () => Swal.fire('Não foi possível excluir', 'Tente de novo em instantes.', 'error')
      });
    });
  }
}
