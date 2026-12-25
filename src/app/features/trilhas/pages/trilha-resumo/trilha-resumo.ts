import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { DisciplinaResumo, Trilha, TrilhaService } from '../../services/trilha-service';

interface GrupoDisciplinas {
  titulo: string;
  questoes: number;
  itens: DisciplinaResumo[];
}

@Component({
  selector: 'app-trilha-resumo',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './trilha-resumo.html',
  styleUrls: ['../../trilhas.css', './trilha-resumo.css']
})
export class TrilhaResumo implements OnInit {
  private trilhaService = inject(TrilhaService);

  readonly slug = 'oab';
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

  /** Separa as disciplinas pelo peso na prova, da mais para a menos cobrada. */
  private agrupar(disciplinas: DisciplinaResumo[]): GrupoDisciplinas[] {
    const faixas = [
      { titulo: 'Mais cobradas', min: 6, max: Infinity },
      { titulo: 'Peso médio', min: 3, max: 5 },
      { titulo: 'Menos cobradas', min: 0, max: 2 }
    ];
    return faixas
      .map(({ titulo, min, max }) => {
        const itens = disciplinas.filter((d) => d.questoesNaProva >= min && d.questoesNaProva <= max);
        return { titulo, itens, questoes: itens.reduce((soma, d) => soma + d.questoesNaProva, 0) };
      })
      .filter((grupo) => grupo.itens.length > 0);
  }
}
