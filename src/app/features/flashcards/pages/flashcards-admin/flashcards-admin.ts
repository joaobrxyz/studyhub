import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import Swal from 'sweetalert2';
import { FlashcardForm } from '../../components/flashcard-form/flashcard-form';
import { Flashcard, FlashcardService, SalvarFlashcard } from '../../services/flashcard-service';

interface GrupoDeCartoes {
  titulo: string;
  cartoes: Flashcard[];
}

/** Importa cartões prontos e publica depois da revisão. A API só atende administradores. */
@Component({
  selector: 'app-flashcards-admin',
  standalone: true,
  imports: [CommonModule, RouterModule, FlashcardForm],
  templateUrl: './flashcards-admin.html',
  styleUrls: ['../../../trilhas/trilhas.css', '../flashcards-inicio/flashcards-inicio.css']
})
export class FlashcardsAdmin implements OnInit {
  private flashcardService = inject(FlashcardService);

  grupos: GrupoDeCartoes[] | null = null;
  total = 0;
  editando: string | null = null;
  erro = '';
  aviso = '';
  ocupado = false;

  ngOnInit(): void {
    this.carregar();
  }

  carregar(): void {
    this.flashcardService.listarPendentes().subscribe({
      next: (cartoes) => {
        this.total = cartoes.length;
        const titulos = [...new Set(cartoes.map((c) => this.tituloDoGrupo(c)))];
        this.grupos = titulos.map((titulo) => ({ titulo, cartoes: cartoes.filter((c) => this.tituloDoGrupo(c) === titulo) }));
      },
      error: (err) => (this.erro = err.status === 403
        ? 'Só administradores podem revisar os cartões prontos.'
        : 'Não foi possível carregar os cartões. Atualize a página.')
    });
  }

  async importar(evento: Event): Promise<void> {
    const campo = evento.target as HTMLInputElement;
    const arquivo = campo.files?.[0];
    campo.value = ''; // Permite escolher o mesmo arquivo de novo
    if (!arquivo) return;

    this.erro = '';
    this.aviso = '';
    let cartoes: SalvarFlashcard[];
    try {
      cartoes = JSON.parse(await arquivo.text());
      if (!Array.isArray(cartoes)) throw new Error();
    } catch {
      this.erro = 'O arquivo precisa ser um JSON com uma lista de cartões.';
      return;
    }

    this.ocupado = true;
    this.flashcardService.importar(cartoes).subscribe({
      next: ({ importados }) => {
        const repetidos = cartoes.length - importados;
        this.aviso = `${importados} cartões importados.` + (repetidos > 0 ? ` ${repetidos} já existiam e não foram alterados.` : '');
        this.concluir();
      },
      error: (err) => this.falhar(err, 'Não foi possível importar os cartões.')
    });
  }

  publicar(cartoes: Flashcard[]): void {
    this.ocupado = true;
    this.erro = '';
    this.flashcardService.publicar(cartoes.map((c) => c.id)).subscribe({
      next: () => {
        this.aviso = cartoes.length === 1 ? 'Cartão publicado.' : `${cartoes.length} cartões publicados.`;
        this.concluir();
      },
      error: (err) => this.falhar(err, 'Não foi possível publicar.')
    });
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
        next: () => this.concluir(),
        error: (err) => this.falhar(err, 'Não foi possível excluir.')
      });
    });
  }

  aoSalvar(): void {
    this.editando = null;
    this.carregar();
  }

  private tituloDoGrupo(c: Flashcard): string {
    return `${c.tituloDisciplina}: ${c.tituloTema}`;
  }

  private concluir(): void {
    this.ocupado = false;
    this.carregar();
  }

  private falhar(err: { error?: { error?: string } }, mensagem: string): void {
    this.ocupado = false;
    this.erro = err.error?.error ?? mensagem;
  }
}
