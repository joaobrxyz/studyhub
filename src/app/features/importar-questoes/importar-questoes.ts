import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { Questao } from '../../core/models/Question';
import { QuestionCard } from '../questions/components/question-card/question-card';
import { QuestionService } from '../questions/services/questionService';
import { ReporteService } from '../reportes/reporte-service';
import { conferirQuestoes } from './conferir-questoes';

/** Quantos ids cabem no endereço de uma busca. */
const POR_BUSCA = 50;

/** Envia um arquivo de questões para o banco, só para o administrador. A API recusa as outras contas. */
@Component({
  selector: 'app-importar-questoes',
  standalone: true,
  imports: [CommonModule, QuestionCard],
  templateUrl: './importar-questoes.html',
  styleUrls: ['../trilhas/trilhas.css', './importar-questoes.css']
})
export class ImportarQuestoes implements OnInit {
  private service = inject(QuestionService);
  private reportes = inject(ReporteService);

  acesso: 'conferindo' | 'liberado' | 'negado' | 'falha' = 'conferindo';
  arquivo = '';
  questoes: Questao[] = [];
  erros: string[] = [];
  materias: { nome: string; total: number }[] = [];
  repetidas: number | null = null; // Null enquanto a busca não termina
  posicao = 0;
  salvando = false;
  salvas = 0;
  erroAoSalvar = '';

  ngOnInit(): void {
    this.conferirAcesso();
  }

  /** A lista de avisos também é só do administrador, então serve para saber se a conta tem acesso. */
  conferirAcesso(): void {
    this.acesso = 'conferindo';
    this.reportes.getAbertos().subscribe({
      next: () => (this.acesso = 'liberado'),
      error: (e: HttpErrorResponse) => (this.acesso = e.status === 403 ? 'negado' : 'falha')
    });
  }

  async escolher(campo: HTMLInputElement): Promise<void> {
    const arquivo = campo.files?.[0];
    if (!arquivo) return;
    const { questoes, erros } = conferirQuestoes(await arquivo.text());
    campo.value = ''; // Permite escolher o mesmo arquivo depois de corrigir

    this.arquivo = arquivo.name;
    this.erros = erros;
    this.questoes = erros.length ? [] : questoes;
    this.posicao = 0;
    this.salvas = 0;
    this.erroAoSalvar = '';
    this.repetidas = null;
    const contagem = new Map<string, number>();
    this.questoes.forEach((q) => contagem.set(q.disciplina, (contagem.get(q.disciplina) ?? 0) + 1));
    this.materias = [...contagem].map(([nome, total]) => ({ nome, total }));
    if (this.questoes.length) await this.contarRepetidas();
  }

  async contarRepetidas(): Promise<void> {
    const lista = this.questoes;
    this.erroAoSalvar = '';
    try {
      let total = 0;
      for (let i = 0; i < lista.length; i += POR_BUSCA) {
        const ids = lista.slice(i, i + POR_BUSCA).map((q) => q.id);
        total += (await firstValueFrom(this.service.buscarPorIds(ids))).length;
      }
      if (lista === this.questoes) this.repetidas = total; // Outro arquivo pode ter sido escolhido durante a busca
    } catch {
      if (lista === this.questoes) this.erroAoSalvar = 'Não foi possível ver quais questões já estão no site.';
    }
  }

  salvar(): void {
    this.salvando = true;
    this.erroAoSalvar = '';
    this.service.salvarQuestoes(this.questoes).subscribe({
      next: () => {
        this.salvas = this.questoes.length;
        this.salvando = false;
        this.questoes = [];
      },
      error: (e: HttpErrorResponse) => {
        this.salvando = false;
        this.erroAoSalvar = e.status === 403
          ? 'Esta conta não pode salvar questões.'
          : 'Não foi possível salvar. Pode tentar de novo: as questões não ficam duplicadas.';
      }
    });
  }
}
