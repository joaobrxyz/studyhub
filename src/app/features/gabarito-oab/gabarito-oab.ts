import { HttpClient } from '@angular/common/http';
import { Component, OnDestroy, OnInit, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  ACERTOS_PARA_PASSAR, ARQUIVO_DO_GABARITO_OAB, CORES_DO_CADERNO, CorDoCaderno, DATAS_DO_EXAME, GabaritoOab, PERGUNTAS, QUESTOES_DA_OAB,
  gabaritoPublicado
} from '../../core/seo/gabarito-oab';
import { Medicao } from '../../core/services/medicao';

const CHAVE = 'studyhub_oab48';
const INICIO_DA_PROVA = Date.parse('2027-01-10T13:00:00-03:00');
/** A partir desta hora, dá para sair com o caderno. */
const SAIDA_COM_CADERNO = Date.parse('2027-01-10T17:00:00-03:00');
const DIA = 24 * 60 * 60 * 1000;

/** Gabarito do 48º Exame. A pessoa marca o que respondeu e, quando a FGV publica, vê a nota. */
@Component({
  selector: 'app-gabarito-oab',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './gabarito-oab.html',
  styleUrl: './gabarito-oab.css'
})
export class GabaritoDaOab implements OnInit, OnDestroy {
  private http = inject(HttpClient);
  private medicao = inject(Medicao);

  readonly cores = CORES_DO_CADERNO;
  readonly datas = DATAS_DO_EXAME;
  readonly perguntas = PERGUNTAS;
  readonly letras = ['A', 'B', 'C', 'D'];
  readonly questoes = Array.from({ length: QUESTOES_DA_OAB }, (_, i) => i);
  readonly total = QUESTOES_DA_OAB;
  readonly minimo = ACERTOS_PARA_PASSAR;

  gabarito: GabaritoOab | null = null;
  cor: CorDoCaderno | null = null;
  /** Letra marcada em cada questão, a partir da posição 0. */
  respostas: Record<number, string> = {};
  agora = Date.now();
  private relogio?: ReturnType<typeof setInterval>;
  private medido = false;

  constructor() {
    try {
      const salvo = JSON.parse(localStorage.getItem(CHAVE) ?? 'null');
      if (salvo) ({ cor: this.cor, respostas: this.respostas } = salvo);
    } catch {
      // Sem armazenamento, as respostas só não ficam para a próxima visita
    }
  }

  ngOnInit(): void {
    this.buscar();
    // Na noite da prova, a nota aparece sem precisar recarregar a página
    this.relogio = setInterval(() => {
      this.agora = Date.now();
      if (!this.publicado && this.marcando && !document.hidden) this.buscar();
    }, 60_000);
  }

  ngOnDestroy(): void {
    clearInterval(this.relogio);
  }

  private buscar(): void {
    // O endereço muda a cada minuto para o navegador não devolver o arquivo antigo
    this.http.get<GabaritoOab>(`${ARQUIVO_DO_GABARITO_OAB}?m=${Math.floor(Date.now() / 60_000)}`).subscribe({
      next: (gabarito) => {
        this.gabarito = gabarito;
        this.medir();
      },
      error: () => {} // Tenta de novo no próximo minuto
    });
  }

  get publicado(): boolean {
    return !!this.gabarito && gabaritoPublicado(this.gabarito);
  }

  /** Já dá para marcar as respostas. */
  get marcando(): boolean {
    return this.agora >= SAIDA_COM_CADERNO;
  }

  get situacao(): string {
    if (this.publicado) return 'Gabarito preliminar publicado';
    if (this.marcando) return 'O gabarito sai até as 22h';
    if (this.agora >= INICIO_DA_PROVA) return 'A prova está acontecendo';
    const hoje = new Date(this.agora - 3 * 60 * 60 * 1000).toISOString().slice(0, 10);
    const dias = Math.round((Date.parse('2027-01-10') - Date.parse(hoje)) / DIA);
    return dias === 0 ? 'A prova é hoje, às 13h' : dias === 1 ? 'A prova é amanhã, às 13h' : `Faltam ${dias} dias para a prova`;
  }

  escolherCor(cor: CorDoCaderno): void {
    this.cor = cor;
    this.guardar();
  }

  marcar(questao: number, letra: string): void {
    if (this.respostas[questao] === letra) delete this.respostas[questao];
    else this.respostas[questao] = letra;
    this.guardar();
  }

  limpar(): void {
    this.respostas = {};
    this.guardar();
  }

  private guardar(): void {
    this.medir();
    try {
      localStorage.setItem(CHAVE, JSON.stringify({ cor: this.cor, respostas: this.respostas }));
    } catch {
      // Ver o construtor
    }
  }

  get marcadas(): number {
    return Object.keys(this.respostas).length;
  }

  /** Respostas da cor escolhida, ou vazio enquanto ela não saiu. */
  get oficial(): string {
    return (this.cor && this.gabarito?.[this.cor]) || '';
  }

  /** A anulada vale ponto para todos. */
  get acertos(): number {
    const oficial = this.oficial;
    return this.questoes.filter((q) => oficial[q] === 'X' || (this.respostas[q] && oficial[q] === this.respostas[q])).length;
  }

  get anuladas(): number {
    return [...this.oficial].filter((l) => l === 'X').length;
  }

  estado(questao: number, letra: string): string {
    const certa = this.oficial[questao];
    const marcada = this.respostas[questao] === letra;
    if (!certa) return marcada ? 'marcada' : '';
    if (certa === letra) return 'certa';
    return marcada ? (certa === 'X' ? 'marcada' : 'errada') : '';
  }

  private medir(): void {
    if (this.medido || !this.oficial || this.marcadas < QUESTOES_DA_OAB / 2) return;
    this.medido = true;
    this.medicao.evento('gabarito_corrigido', { prova: 'oab-48' });
  }
}
