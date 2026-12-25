import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { TrilhaService } from '../../services/trilha-service';
import { buscarTrilhaInfo } from '../../trilhas-info';

/** Apresenta as regras da prova e gera o simulado. */
@Component({
  selector: 'app-trilha-simulado',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './trilha-simulado.html',
  styleUrls: ['../../trilhas.css', './trilha-simulado.css']
})
export class TrilhaSimulado {
  private router = inject(Router);
  private trilhaService = inject(TrilhaService);

  readonly slug = inject(ActivatedRoute).snapshot.paramMap.get('slug')!;
  readonly info = buscarTrilhaInfo(this.slug);
  /** Slug da prova que está sendo sorteada. */
  gerando: string | null = null;
  erro: 'limite' | 'falha' | null = null;

  comecar(prova: string): void {
    this.gerando = prova;
    this.erro = null;
    this.trilhaService.gerarProva(this.slug, prova).subscribe({
      next: ({ id }) => this.router.navigate(['/trilhas', this.slug, 'simulado', id]),
      error: (err) => {
        this.gerando = null;
        this.erro = err.status === 429 ? 'limite' : 'falha';
      }
    });
  }
}
