import { Component, OnInit, inject } from '@angular/core';
import { CommonModule, ViewportScroller } from '@angular/common';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { Questao } from '../../../../core/models/Question';
import { QuestionCard } from '../../../questions/components/question-card/question-card';
import { TemaDetalhe, TrilhaService } from '../../services/trilha-service';
import { buscarTrilhaInfo } from '../../trilhas-info';

/** Estudo de um tema da trilha. Sem tema na rota, mostra a revisão dos erros. */
@Component({
  selector: 'app-trilha-estudo',
  standalone: true,
  imports: [CommonModule, RouterModule, QuestionCard],
  templateUrl: './trilha-estudo.html',
  styleUrls: ['../../trilhas.css', '../../questoes.css', './trilha-estudo.css']
})
export class TrilhaEstudo implements OnInit {
  private route = inject(ActivatedRoute);
  private trilhaService = inject(TrilhaService);
  private sanitizer = inject(DomSanitizer);
  private scroller = inject(ViewportScroller);

  readonly slug = this.route.snapshot.paramMap.get('slug')!;
  readonly info = buscarTrilhaInfo(this.slug);
  disciplina: string | null = null;
  tema: TemaDetalhe | null = null;
  videoUrl: SafeResourceUrl | null = null;
  urlBusca = '';

  questoes: Questao[] = [];
  resultados: Record<string, boolean> = {};
  indice = 0;
  alternativaSelecionada: string | null = null;
  mostrarResultado = false;
  finalizado = false;

  carregando = true;
  erro = false;

  ngOnInit(): void {
    // O Angular reaproveita o componente ao ir para o próximo tema, então escuta a rota.
    this.route.paramMap.subscribe(() => this.carregar());
  }

  carregar(): void {
    const temaSlug = this.route.snapshot.paramMap.get('tema');
    this.disciplina = this.route.snapshot.paramMap.get('disciplina');
    this.carregando = true;
    this.erro = false;
    this.tema = null;
    this.videoUrl = null;
    this.scroller.scrollToPosition([0, 0]);

    if (this.disciplina && temaSlug) {
      this.trilhaService.getTema(this.slug, this.disciplina, temaSlug).subscribe({
        next: (tema) => {
          this.tema = tema;
          this.urlBusca =
            'https://www.youtube.com/results?search_query=' + encodeURIComponent(`aula ${this.info?.busca ?? ''} ${tema.tituloDisciplina} ${tema.titulo}`);
          if (tema.aula) {
            this.videoUrl = this.sanitizer.bypassSecurityTrustResourceUrl(
              `https://www.youtube-nocookie.com/embed/${encodeURIComponent(tema.aula.videoId)}`
            );
          }
          // O plano pede para refazer o tema inteiro, então as respostas antigas não aparecem
          const refazer = this.route.snapshot.queryParamMap.has('refazer');
          this.iniciar(tema.questoes, refazer ? {} : { ...tema.resultados });
        },
        error: () => this.falhar()
      });
    } else {
      this.trilhaService.getRevisao(this.slug).subscribe({
        next: (questoes) => this.iniciar(questoes, {}),
        error: () => this.falhar()
      });
    }
  }

  get questao(): Questao {
    return this.questoes[this.indice];
  }

  get acertos(): number {
    return this.questoes.filter((q) => this.resultados[q.id]).length;
  }

  get temPendente(): boolean {
    return this.proximaPendente(0) !== -1;
  }

  // O QuestionCard já grava a resposta no histórico; aqui só atualizamos a tela.
  responder(): void {
    this.mostrarResultado = true;
    this.resultados[this.questao.id] = this.alternativaSelecionada === this.questao.resposta;
  }

  irPara(indice: number): void {
    this.finalizado = false;
    this.indice = indice;
    this.alternativaSelecionada = null;
    this.mostrarResultado = false;
  }

  proxima(): void {
    const pendente = this.proximaPendente(this.indice + 1);
    if (pendente === -1) {
      this.finalizado = true;
    } else {
      this.irPara(pendente);
    }
    this.scroller.scrollToAnchor('questoes');
  }

  refazer(): void {
    this.iniciar(this.questoes, {});
    this.scroller.scrollToAnchor('questoes');
  }

  estado(q: Questao): string {
    if (!(q.id in this.resultados)) return 'não respondida';
    return this.resultados[q.id] ? 'certa' : 'errada';
  }

  private iniciar(questoes: Questao[], resultados: Record<string, boolean>): void {
    this.questoes = questoes;
    this.resultados = resultados;
    this.irPara(Math.max(this.proximaPendente(0), 0));
    this.finalizado = questoes.length > 0 && this.proximaPendente(0) === -1;
    this.carregando = false;
  }

  /** Primeira questão sem resposta a partir do índice, dando a volta na lista; -1 se não houver. */
  private proximaPendente(inicio: number): number {
    for (let i = 0; i < this.questoes.length; i++) {
      const pos = (inicio + i) % this.questoes.length;
      if (!(this.questoes[pos].id in this.resultados)) return pos;
    }
    return -1;
  }

  private falhar(): void {
    this.erro = true;
    this.carregando = false;
  }
}
