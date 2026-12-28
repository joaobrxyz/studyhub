import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { Observable, catchError, forkJoin, of } from 'rxjs';
import { Materia, TrilhaService } from '../../services/trilha-service';
import { buscarTrilhaInfo, ehCurso } from '../../trilhas-info';

/** Apresenta as regras da prova e gera o simulado. */
@Component({
  selector: 'app-trilha-simulado',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './trilha-simulado.html',
  styleUrls: ['../../trilhas.css', './trilha-simulado.css']
})
export class TrilhaSimulado implements OnInit {
  private router = inject(Router);
  private trilhaService = inject(TrilhaService);

  readonly slug = inject(ActivatedRoute).snapshot.paramMap.get('slug')!;
  readonly info = buscarTrilhaInfo(this.slug);
  /** Slug da prova que está sendo sorteada. */
  gerando: string | null = null;
  erro: 'limite' | 'falha' | null = null;

  /** Curso superior: a pessoa escolhe as matérias e o tamanho. */
  readonly curso = ehCurso(this.slug);
  readonly tamanhos = [10, 20, 30, 40];
  questoes = 20;
  materias: Materia[] = [];
  escolhidas = new Set<string>();
  temSemestre = false;
  erroMaterias = false;

  ngOnInit(): void {
    if (this.curso) this.carregarMaterias();
  }

  carregarMaterias(): void {
    this.erroMaterias = false;
    forkJoin([
      this.trilhaService.getMaterias(this.slug),
      this.trilhaService.getTrilha(this.slug).pipe(catchError(() => of(null)))
    ]).subscribe({
      next: ([materias, trilha]) => {
        const doSemestre = trilha?.semestre?.materias ?? [];
        this.temSemestre = doSemestre.length > 0;
        this.escolhidas = new Set(doSemestre);
        // As do semestre primeiro
        this.materias = [...materias].sort((a, b) => Number(this.escolhidas.has(b.slug)) - Number(this.escolhidas.has(a.slug)));
      },
      error: () => (this.erroMaterias = true)
    });
  }

  alternar(materia: string): void {
    if (!this.escolhidas.delete(materia)) this.escolhidas.add(materia);
  }

  comecarDoCurso(): void {
    this.gerar('curso', this.trilhaService.gerarSimuladoDoCurso(this.slug, [...this.escolhidas], this.questoes));
  }

  comecar(prova: string): void {
    this.gerar(prova, this.trilhaService.gerarProva(this.slug, prova));
  }

  private gerar(prova: string, pedido: Observable<{ id: string }>): void {
    this.gerando = prova;
    this.erro = null;
    pedido.subscribe({
      next: ({ id }) => this.router.navigate(['/trilhas', this.slug, 'simulado', id]),
      error: (err) => {
        this.gerando = null;
        this.erro = err.status === 429 ? 'limite' : 'falha';
      }
    });
  }
}
