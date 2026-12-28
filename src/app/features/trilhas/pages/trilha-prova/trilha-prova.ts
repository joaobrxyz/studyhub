import { Component, OnDestroy, OnInit, inject } from '@angular/core';
import { CommonModule, ViewportScroller } from '@angular/common';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { Observable, concatMap, of, tap } from 'rxjs';
import Swal from 'sweetalert2';
import { Questao } from '../../../../core/models/Question';
import { Medicao } from '../../../../core/services/medicao';
import { QuestionCard } from '../../../questions/components/question-card/question-card';
import { HistoricoService } from '../../../questions/services/historico-service';
import { Cronometro } from '../../../simulados/components/cronometro/cronometro';
import { SimuladoService } from '../../../simulados/services/simulado';
import { ItemProva, Prova, TrilhaService } from '../../services/trilha-service';
import { buscarTrilhaInfo } from '../../trilhas-info';
import { desenharCartao, nomeCurto } from '../../cartao-resultado';

/** Andamento guardado no navegador, para o aluno poder parar e voltar. */
interface Andamento {
  respostas: Record<string, string | undefined>;
  segundos: number;
  indice: number;
  finalizado: boolean;
  tentativaSalva: boolean;
  historicoSalvo: boolean;
}

interface MateriaDaProva {
  slug: string;
  titulo: string;
  indices: number[];
}

interface ResultadoDaMateria extends MateriaDaProva {
  acertos: number;
  temasErrados: { slug: string; titulo: string }[];
}

// Limita o salto do relógio: com o computador suspenso, o tempo não corre.
const MAXIMO_ENTRE_TIQUES = 120;

@Component({
  selector: 'app-trilha-prova',
  standalone: true,
  imports: [CommonModule, RouterModule, QuestionCard, Cronometro],
  templateUrl: './trilha-prova.html',
  styleUrls: ['../../trilhas.css', '../../questoes.css', './trilha-prova.css']
})
export class TrilhaProva implements OnInit, OnDestroy {
  private route = inject(ActivatedRoute);
  private trilhaService = inject(TrilhaService);
  private simuladoService = inject(SimuladoService);
  private historicoService = inject(HistoricoService);
  private scroller = inject(ViewportScroller);
  private medicao = inject(Medicao);

  readonly slug = this.route.snapshot.paramMap.get('slug')!;
  readonly id = this.route.snapshot.paramMap.get('id')!;
  readonly info = buscarTrilhaInfo(this.slug);

  prova: Prova | null = null;
  materias: MateriaDaProva[] = [];
  resultado: ResultadoDaMateria[] = [];
  acertos = 0;
  andamento: Andamento = this.novoAndamento();
  erro = false;
  erroAoSalvar = false;
  salvando = false;
  compartilhando = false;
  tempoEsgotado = false;
  cronometroVisivel = true;

  private relogio?: ReturnType<typeof setInterval>;
  private ultimoTique = 0;

  ngOnInit(): void {
    this.scroller.scrollToPosition([0, 0]);
    this.carregar();
  }

  ngOnDestroy(): void {
    this.pararRelogio();
    if (this.prova) this.guardar();
  }

  carregar(): void {
    this.erro = false;
    this.trilhaService.getProva(this.slug, this.id).subscribe({
      next: (prova) => {
        this.andamento = this.recuperar();
        this.andamento.indice = Math.max(0, Math.min(this.andamento.indice, prova.questoes.length - 1));
        this.materias = this.agrupar(prova.itens);
        this.prova = prova;
        if (this.andamento.finalizado) {
          this.corrigir();
        } else if (prova.questoes.length > 0) {
          // Quem volta para continuar já foi contado
          if (this.andamento.segundos === 0) this.medicao.evento('prova_inicio', { trilha: this.slug, prova: prova.nome });
          this.iniciarRelogio();
        }
      },
      error: () => (this.erro = true)
    });
  }

  get questao(): Questao {
    return this.prova!.questoes[this.andamento.indice];
  }

  get item(): ItemProva {
    return this.prova!.itens[this.andamento.indice];
  }

  get respondidas(): number {
    return this.prova!.questoes.filter((q) => this.andamento.respostas[q.id]).length;
  }

  get segundosRestantes(): number {
    return Math.max(0, Math.ceil(this.prova!.duracaoMinutos * 60 - this.andamento.segundos));
  }

  get tempoGasto(): string {
    return this.formatar(Math.floor(this.andamento.segundos));
  }

  get percentual(): number {
    return Math.round((this.acertos / this.prova!.questoes.length) * 100);
  }

  /** Quantos acertos faltaram para o mínimo; null quando a prova não tem mínimo. */
  get faltaram(): number | null {
    const minimo = this.prova!.acertosParaPassar;
    return minimo === null ? null : Math.max(0, minimo - this.acertos);
  }

  get limite(): string {
    const minutos = this.prova!.duracaoMinutos % 60;
    return `${Math.floor(this.prova!.duracaoMinutos / 60)}h${minutos ? String(minutos).padStart(2, '0') : ''}`;
  }

  /** Na prova real, o número é o do caderno. Uma questão anulada deixa um salto. */
  numero(indice: number): number {
    const { cor, questoes } = this.prova!;
    return (cor && questoes[indice].numeros?.[cor]) || indice + 1;
  }

  acertou(q: Questao): boolean {
    return this.andamento.respostas[q.id] === q.resposta;
  }

  responder(alternativa: string): void {
    this.andamento.respostas[this.questao.id] = alternativa;
    this.guardar();
  }

  irPara(indice: number): void {
    this.andamento.indice = indice;
    this.guardar();
    this.scroller.scrollToAnchor('questao');
  }

  estado(q: Questao): string {
    if (this.andamento.finalizado) return this.acertou(q) ? 'certa' : 'errada';
    return this.andamento.respostas[q.id] ? 'respondida' : 'em branco';
  }

  entregar(): void {
    const emBranco = this.prova!.questoes.length - this.respondidas;
    Swal.fire({
      title: 'Entregar a prova?',
      text: emBranco > 0
        ? `Você deixou ${emBranco} ${emBranco === 1 ? 'questão' : 'questões'} em branco. Depois de entregar, não dá para mudar.`
        : 'Depois de entregar, não dá para mudar as respostas.',
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: 'Entregar prova',
      cancelButtonText: 'Continuar respondendo',
      confirmButtonColor: this.info?.cor,
      reverseButtons: true
    }).then((r) => {
      // O tempo pode ter acabado com o aviso aberto.
      if (r.isConfirmed && !this.andamento.finalizado) this.finalizar();
    });
  }

  refazer(): void {
    this.andamento = this.novoAndamento();
    this.tempoEsgotado = false;
    this.erroAoSalvar = false;
    this.guardar();
    this.iniciarRelogio();
    this.scroller.scrollToPosition([0, 0]);
  }

  /** No celular, abre a lista de aplicativos com a imagem pronta. No computador, mostra a imagem para baixar. */
  async compartilhar(): Promise<void> {
    const prova = this.prova!;
    const nome = nomeCurto(prova.nome);
    const endereco = `https://studyhub.com.br${prova.cor ? '/provas/' : '/experimentar/'}${this.slug}?utm_source=resultado&utm_medium=compartilhar`;
    const texto = `Fiz ${this.acertos} de ${prova.questoes.length} no ${nome}. Faça você também: ${endereco}`;

    this.compartilhando = true;
    try {
      const imagem = await desenharCartao({
        prova: nome, acertos: this.acertos, total: prova.questoes.length, tempo: this.tempoCurto,
        passou: this.faltaram === 0, cor: this.info?.cor ?? '#1d4ed8'
      });
      const arquivo = new File([imagem], 'resultado-studyhub.png', { type: 'image/png' });
      const noCelular = matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [arquivo] });
      if (noCelular) {
        await navigator.share({ files: [arquivo], text: texto });
        this.medicao.evento('share', { method: 'celular', content_type: 'resultado', item_id: nome });
      } else {
        await this.mostrarImagem(imagem, texto, nome);
      }
    } catch (erro) {
      // Fechar a lista de aplicativos sem escolher também cai aqui
      if ((erro as Error)?.name !== 'AbortError') Swal.fire('Não foi possível criar a imagem', 'Tente de novo.', 'error');
    } finally {
      this.compartilhando = false;
    }
  }

  private async mostrarImagem(imagem: Blob, texto: string, nome: string): Promise<void> {
    const url = URL.createObjectURL(imagem);
    const r = await Swal.fire({
      title: 'Seu resultado',
      text: 'Baixe a imagem e anexe no post.',
      imageUrl: url,
      imageHeight: 380,
      imageAlt: texto,
      showDenyButton: true,
      showCloseButton: true,
      confirmButtonText: 'Baixar imagem',
      denyButtonText: 'Escrever no X',
      confirmButtonColor: this.info?.cor,
      denyButtonColor: '#0f172a',
      // Baixar não fecha a janela, para a pessoa poder postar em seguida
      preConfirm: () => {
        const link = document.createElement('a');
        link.href = url;
        link.download = 'resultado-studyhub.png';
        link.click();
        this.medicao.evento('share', { method: 'baixar', content_type: 'resultado', item_id: nome });
        return false;
      }
    });
    URL.revokeObjectURL(url);
    if (r.isDenied) {
      window.open(`https://x.com/intent/post?text=${encodeURIComponent(texto)}`, '_blank', 'noopener');
      this.medicao.evento('share', { method: 'x', content_type: 'resultado', item_id: nome });
    }
  }

  /** "4h12" ou "35 min", para a imagem. */
  private get tempoCurto(): string {
    const minutos = Math.max(1, Math.round(this.andamento.segundos / 60));
    return minutos < 60 ? `${minutos} min` : `${Math.floor(minutos / 60)}h${String(minutos % 60).padStart(2, '0')}`;
  }

  /** Grava a tentativa e depois o histórico; ao tentar de novo, não repete o que já foi salvo. */
  salvarResultado(): void {
    const prova = this.prova!;
    const { respostas, segundos } = this.andamento;
    const total = prova.questoes.length;

    const tentativa$: Observable<unknown> = this.andamento.tentativaSalva ? of(null) : this.simuladoService.salvarTentativa(prova.id, {
      usuarioId: '', // A API usa o do token
      simuladoId: prova.id,
      nomeSimulado: prova.nome,
      dataFim: new Date(),
      tempoTotalSegundos: Math.floor(segundos),
      totalAcertos: this.acertos,
      totalQuestoes: total,
      porcentagemAcerto: 0, // Calculado na API
      dificuldadeSimulado: prova.dificuldade,
      apenasErros: false,
      detalhesRespostas: prova.questoes.map((q) => ({
        questaoId: q.id,
        alternativaMarcada: respostas[q.id] ?? '',
        correta: this.acertou(q),
        tempoGastoSegundos: Math.floor(segundos / total)
      }))
    });

    // Questões em branco não entram no histórico, como nos outros simulados.
    const lote = prova.questoes
      .filter((q) => respostas[q.id])
      .map((q) => ({ questaoId: q.id, acertou: this.acertou(q), topicos: q.topicos || [] }));

    this.salvando = true;
    this.erroAoSalvar = false;
    tentativa$.pipe(
      tap(() => (this.andamento.tentativaSalva = true)),
      concatMap((): Observable<unknown> => lote.length > 0 && !this.andamento.historicoSalvo
        ? this.historicoService.registrarTentativasEmLote(lote)
        : of(null))
    ).subscribe({
      complete: () => {
        this.andamento.historicoSalvo = true;
        this.salvando = false;
        this.guardar();
      },
      error: () => {
        this.erroAoSalvar = true;
        this.salvando = false;
        this.guardar();
      }
    });
  }

  private finalizar(): void {
    this.pararRelogio();
    this.andamento.finalizado = true;
    this.corrigir();
    this.medicao.evento('prova_fim', {
      trilha: this.slug, prova: this.prova!.nome, acertos: this.acertos, total: this.prova!.questoes.length, respondidas: this.respondidas
    });
    this.guardar();
    this.salvarResultado();
    this.scroller.scrollToPosition([0, 0]);
  }

  private corrigir(): void {
    const { questoes, itens } = this.prova!;
    this.acertos = questoes.filter((q) => this.acertou(q)).length;
    this.resultado = this.materias
      .map((m) => {
        const errados = m.indices.filter((i) => !this.acertou(questoes[i])).map((i) => itens[i]);
        const temas = new Map(errados.map((i) => [i.tema, { slug: i.tema, titulo: i.tituloTema }]));
        return { ...m, acertos: m.indices.length - errados.length, temasErrados: [...temas.values()] };
      })
      // Onde o aluno perdeu mais pontos vem primeiro
      .sort((a, b) => b.indices.length - b.acertos - (a.indices.length - a.acertos));
    this.andamento.indice = Math.max(0, questoes.findIndex((q) => !this.acertou(q)));
    this.erroAoSalvar = !(this.andamento.tentativaSalva && this.andamento.historicoSalvo);
  }

  private agrupar(itens: ItemProva[]): MateriaDaProva[] {
    const materias = new Map<string, MateriaDaProva>();
    itens.forEach((item, i) => {
      const materia = materias.get(item.disciplina) ?? { slug: item.disciplina, titulo: item.tituloDisciplina, indices: [] };
      materia.indices.push(i);
      materias.set(item.disciplina, materia);
    });
    return [...materias.values()];
  }

  private iniciarRelogio(): void {
    this.pararRelogio();
    this.ultimoTique = Date.now();
    this.relogio = setInterval(() => {
      const agora = Date.now();
      this.andamento.segundos += Math.min((agora - this.ultimoTique) / 1000, MAXIMO_ENTRE_TIQUES);
      this.ultimoTique = agora;
      this.guardar();
      if (this.segundosRestantes === 0) {
        this.tempoEsgotado = true;
        Swal.close();
        this.finalizar();
      }
    }, 1000);
  }

  private pararRelogio(): void {
    clearInterval(this.relogio);
  }

  private formatar(segundos: number): string {
    const partes = [Math.floor(segundos / 3600), Math.floor((segundos % 3600) / 60), segundos % 60];
    return partes.map((n) => String(n).padStart(2, '0')).join(':');
  }

  private novoAndamento(): Andamento {
    return { respostas: {}, segundos: 0, indice: 0, finalizado: false, tentativaSalva: false, historicoSalvo: false };
  }

  // O navegador pode bloquear o armazenamento; a prova funciona sem ele, só não dá para retomar.
  private guardar(): void {
    try {
      localStorage.setItem(`studyhub_prova_${this.id}`, JSON.stringify(this.andamento));
    } catch {}
  }

  private recuperar(): Andamento {
    try {
      return { ...this.novoAndamento(), ...JSON.parse(localStorage.getItem(`studyhub_prova_${this.id}`) ?? '{}') };
    } catch {
      return this.novoAndamento();
    }
  }
}
