import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { Auth } from '../../../../core/services/auth';
import { ProgressoTrilha, TrilhaService } from '../../services/trilha-service';
import { TRILHAS } from '../../trilhas-info';

@Component({
  selector: 'app-trilhas-inicio',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './trilhas-inicio.html',
  styleUrls: ['../../trilhas.css', './trilhas-inicio.css']
})
export class TrilhasInicio implements OnInit {
  private authService = inject(Auth);
  private trilhaService = inject(TrilhaService);

  readonly areas = [...new Set(TRILHAS.map((t) => t.area))].map((nome) => ({
    nome,
    trilhas: TRILHAS.filter((t) => t.area === nome)
  }));
  progresso: Record<string, ProgressoTrilha> = {};

  ngOnInit(): void {
    // A página é pública; o progresso só aparece para quem está logado.
    if (this.authService.isLoggedIn()) {
      this.trilhaService.listarProgresso().subscribe({
        next: (lista) => lista.forEach((p) => (this.progresso[p.slug] = p)),
        error: (err) => console.error('Erro ao buscar o progresso das trilhas:', err)
      });
    }
  }

  comecou(slug: string): boolean {
    return this.progresso[slug]?.respondidas > 0;
  }
}
