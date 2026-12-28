import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { Auth } from '../../../../core/services/auth';
import { ProgressoTrilha, TrilhaService } from '../../services/trilha-service';
import { TrilhaCaminho } from '../../components/trilha-caminho/trilha-caminho';
import { COR_DO_CURSO, CURSOS, TRILHAS } from '../../trilhas-info';

@Component({
  selector: 'app-trilhas-inicio',
  standalone: true,
  imports: [CommonModule, RouterModule, TrilhaCaminho],
  templateUrl: './trilhas-inicio.html',
  styleUrls: ['../../trilhas.css', './trilhas-inicio.css']
})
export class TrilhasInicio implements OnInit {
  private trilhaService = inject(TrilhaService);

  readonly trilhas = TRILHAS;
  readonly corDoCurso = COR_DO_CURSO;
  readonly cursos = new Intl.ListFormat('pt-BR').format(CURSOS.map((c) => c.titulo));
  readonly logado = inject(Auth).isLoggedIn();
  progresso: Record<string, ProgressoTrilha> = {};

  ngOnInit(): void {
    // A página é pública; o progresso só aparece para quem está logado.
    if (this.logado) {
      this.trilhaService.listarProgresso().subscribe({
        next: (lista) => lista.forEach((p) => (this.progresso[p.slug] = p)),
        error: (err) => console.error('Erro ao buscar o progresso das trilhas:', err)
      });
    }
  }

  /** Parte da trilha já respondida, de 0 a 1. */
  feito(slug: string): number {
    const p = this.progresso[slug];
    return p?.totalQuestoes ? p.respondidas / p.totalQuestoes : 0;
  }
}
