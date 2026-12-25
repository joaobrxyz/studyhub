import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { Auth } from '../../../../core/services/auth';
import { Trilha, TrilhaService } from '../../services/trilha-service';

@Component({
  selector: 'app-trilhas-inicio',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './trilhas-inicio.html',
  styleUrls: ['../../trilhas.css']
})
export class TrilhasInicio implements OnInit {
  private authService = inject(Auth);
  private trilhaService = inject(TrilhaService);

  oab: Trilha | null = null;

  ngOnInit(): void {
    // A página é pública; o progresso só aparece para quem está logado.
    if (this.authService.isLoggedIn()) {
      this.trilhaService.getTrilha('oab').subscribe({
        next: (trilha) => (this.oab = trilha),
        error: (err) => console.error('Erro ao buscar progresso da trilha:', err)
      });
    }
  }
}
