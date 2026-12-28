import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { finalize } from 'rxjs';
import { Disciplina, TemaResumo, TrilhaService } from '../../services/trilha-service';
import { buscarTrilhaInfo } from '../../trilhas-info';

@Component({
  selector: 'app-trilha-disciplina',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './trilha-disciplina.html',
  styleUrls: ['../../trilhas.css', './trilha-disciplina.css']
})
export class TrilhaDisciplina implements OnInit {
  private route = inject(ActivatedRoute);
  private trilhaService = inject(TrilhaService);

  readonly slug = this.route.snapshot.paramMap.get('slug')!;
  readonly info = buscarTrilhaInfo(this.slug);
  readonly hoje = TrilhaService.dataLocal();
  disciplina: Disciplina | null = null;
  erro = false;
  /** Tema que está sendo tirado do plano ou posto de volta. */
  mudando = '';
  erroAoPular = false;

  ngOnInit(): void {
    this.carregar();
  }

  carregar(): void {
    this.erro = false;
    this.trilhaService.getDisciplina(this.slug, this.route.snapshot.paramMap.get('disciplina')!).subscribe({
      next: (disciplina) => (this.disciplina = disciplina),
      error: () => (this.erro = true)
    });
  }

  pular(tema: TemaResumo): void {
    this.mudando = tema.slug;
    this.erroAoPular = false;
    this.trilhaService.pularTema(this.slug, this.disciplina!.slug, tema.slug, !tema.pulado).pipe(finalize(() => (this.mudando = ''))).subscribe({
      // As datas dos outros temas também mudam
      next: () => this.carregar(),
      error: () => (this.erroAoPular = true)
    });
  }

  concluido(tema: TemaResumo): boolean {
    return tema.respondidas === tema.totalQuestoes;
  }

  situacao(tema: TemaResumo): string {
    if (this.concluido(tema)) return `${tema.acertos} de ${tema.totalQuestoes} certas`;
    if (tema.respondidas > 0) return `${tema.respondidas} de ${tema.totalQuestoes} feitas`;
    return tema.totalQuestoes === 1 ? '1 questão' : `${tema.totalQuestoes} questões`;
  }
}
