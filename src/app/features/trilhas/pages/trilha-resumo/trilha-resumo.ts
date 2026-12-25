import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { DisciplinaResumo, Trilha, TrilhaService } from '../../services/trilha-service';
import { TrilhaCaminho } from '../../components/trilha-caminho/trilha-caminho';
import { buscarTrilhaInfo } from '../../trilhas-info';

interface MateriaNaTela extends DisciplinaResumo {
  tracos: boolean[];
}

interface GrupoDisciplinas {
  titulo: string;
  questoes: number;
  itens: MateriaNaTela[];
}

@Component({
  selector: 'app-trilha-resumo',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, TrilhaCaminho],
  templateUrl: './trilha-resumo.html',
  styleUrls: ['../../trilhas.css', './trilha-resumo.css']
})
export class TrilhaResumo implements OnInit {
  private trilhaService = inject(TrilhaService);

  readonly slug = inject(ActivatedRoute).snapshot.paramMap.get('slug')!;
  readonly info = buscarTrilhaInfo(this.slug);
  trilha: Trilha | null = null;
  grupos: GrupoDisciplinas[] = [];
  erro = false;

  dataProva = '';
  dataMinima = TrilhaService.dataLocal(1);
  erroData = '';

  ngOnInit(): void {
    this.carregar();
  }

  carregar(): void {
    this.erro = false;
    this.trilhaService.getTrilha(this.slug).subscribe({
      next: (trilha) => {
        this.trilha = trilha;
        this.grupos = this.agrupar(trilha.disciplinas);
        this.dataProva = trilha.dataProva ?? '';
      },
      error: () => (this.erro = true)
    });
  }

  salvarData(): void {
    this.erroData = '';
    if (this.dataProva && this.dataProva < this.dataMinima) {
      this.erroData = 'Escolha uma data a partir de amanhã.';
      return;
    }
    this.trilhaService.salvarDataProva(this.slug, this.dataProva || null).subscribe({
      next: () => this.carregar(),
      error: () => (this.erroData = 'Não foi possível salvar a data. Tente de novo.')
    });
  }

  get progresso(): number {
    return this.trilha?.totalQuestoes ? Math.round((this.trilha.respondidas / this.trilha.totalQuestoes) * 100) : 0;
  }

  get taxaAcerto(): number {
    return this.trilha?.respondidas ? Math.round((this.trilha.acertos / this.trilha.respondidas) * 100) : 0;
  }

  /** Junta as disciplinas pelo grupo que vem da API, na ordem em que os grupos aparecem. */
  private agrupar(disciplinas: DisciplinaResumo[]): GrupoDisciplinas[] {
    const peso = (itens: DisciplinaResumo[]) => itens.reduce((soma, d) => soma + d.questoesNaProva, 0);
    return [...new Set(disciplinas.map((d) => d.grupo))]
      .map((titulo) => {
        const itens = disciplinas
          .filter((d) => d.grupo === titulo)
          .map((d) => ({ ...d, tracos: Array.from({ length: d.totalTemas }, (_, i) => i < d.temasConcluidos) }));
        return { titulo, itens, questoes: peso(itens) };
      })
      .sort((a, b) => b.questoes - a.questoes);
  }

  get questoesDaProva(): number {
    return this.grupos.reduce((soma, g) => soma + g.questoes, 0);
  }
}
