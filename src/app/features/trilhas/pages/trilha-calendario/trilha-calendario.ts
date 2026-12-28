import { Component, ElementRef, OnInit, ViewChild, inject } from '@angular/core';
import { ViewportScroller } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Observable, finalize, switchMap } from 'rxjs';
import { Agenda, DiaDaAgenda, SimuladoDoPlano, TemaDaAgenda, TrilhaService } from '../../services/trilha-service';
import { SimuladoDescrito, buscarTrilhaInfo, descreverSimulado } from '../../trilhas-info';

/** Um quadrado do calendário; sem "dia" quando está fora do plano. */
interface Celula {
  data: string;
  numero: number;
  dia?: DiaDaAgenda;
}

/** O plano inteiro em um calendário, para ver o que vem, mudar temas de dia e marcar folgas. */
@Component({
  selector: 'app-trilha-calendario',
  standalone: true,
  imports: [FormsModule, RouterLink],
  templateUrl: './trilha-calendario.html',
  styleUrls: ['../../trilhas.css', './trilha-calendario.css']
})
export class TrilhaCalendario implements OnInit {
  private trilhaService = inject(TrilhaService);
  @ViewChild('painel') private painel?: ElementRef<HTMLElement>;

  readonly slug = inject(ActivatedRoute).snapshot.paramMap.get('slug')!;
  readonly info = buscarTrilhaInfo(this.slug);
  readonly escrever = TrilhaService.escreverData;
  readonly semana = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

  agenda: Agenda | null = null;
  private dias = new Map<string, DiaDaAgenda>();
  /** Matérias com prova em cada dia. No curso superior, a data final do plano não é uma prova. */
  private provas = new Map<string, string[]>();
  mes = ''; // YYYY-MM
  celulas: (Celula | null)[] = [];
  escolhido = '';

  /** Tema ou simulado com o campo de data aberto. */
  mudando: TemaDaAgenda | SimuladoDoPlano | null = null;
  novaData = '';
  folgaAte = '';
  ocupado = false;
  erro = false;
  erroAoMudar = false;
  aviso = '';

  constructor() {
    inject(ViewportScroller).scrollToPosition([0, 0]);
  }

  ngOnInit(): void {
    this.carregar();
  }

  carregar(): void {
    this.erro = false;
    this.trilhaService.getAgenda(this.slug).subscribe({
      next: (agenda) => this.mostrar(agenda),
      error: () => (this.erro = true)
    });
  }

  private mostrar(agenda: Agenda): void {
    this.agenda = agenda;
    this.dias = new Map(agenda.dias.map((d) => [d.data, d]));
    this.provas = new Map();
    for (const p of agenda.provas ?? [{ data: agenda.dataProva ?? '', materia: '' }]) {
      this.provas.set(p.data, [...(this.provas.get(p.data) ?? []), p.materia]);
    }
    if (agenda.dias.length === 0) return;
    if (!this.escolhido) this.escolher(agenda.hoje, false);
    this.verMes(this.mes || agenda.hoje.slice(0, 7));
  }

  verMes(mes: string): void {
    this.mes = mes;
    const [ano, m] = mes.split('-').map(Number);
    const vazias = new Date(ano, m - 1, 1).getDay();
    const total = new Date(ano, m, 0).getDate();
    this.celulas = [
      ...Array.from({ length: vazias }, () => null),
      ...Array.from({ length: total }, (_, i) => {
        const data = `${mes}-${String(i + 1).padStart(2, '0')}`;
        return { data, numero: i + 1, dia: this.dias.get(data) };
      })
    ];
  }

  andar(meses: number): void {
    const [ano, m] = this.mes.split('-').map(Number);
    const novo = new Date(ano, m - 1 + meses, 1);
    this.verMes(`${novo.getFullYear()}-${String(novo.getMonth() + 1).padStart(2, '0')}`);
  }

  get temAnterior(): boolean {
    return this.mes > this.agenda!.dias[0].data.slice(0, 7);
  }

  get temProximo(): boolean {
    return this.mes < this.agenda!.dataProva!.slice(0, 7);
  }

  escolher(data: string, rolar = true): void {
    this.escolhido = data;
    this.mudando = null;
    this.folgaAte = data;
    this.aviso = '';
    this.erroAoMudar = false;
    // No celular, o painel do dia fica abaixo do calendário
    if (rolar) this.painel?.nativeElement.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }

  /** Undefined quando o dia não tem prova; vazio nas trilhas com uma prova só. */
  provaEm(data: string): string | undefined {
    const materias = this.provas.get(data);
    return materias && new Intl.ListFormat('pt-BR').format(materias.filter(Boolean));
  }

  get dia(): DiaDaAgenda | undefined {
    return this.dias.get(this.escolhido);
  }

  get podeMudar(): boolean {
    return this.escolhido >= this.agenda!.hoje && this.escolhido < this.agenda!.dataProva!;
  }

  /** Véspera da prova, o último dia do plano. */
  get ultimoDia(): string {
    return this.agenda!.dias[this.agenda!.dias.length - 1].data;
  }

  nomeDoDia(data: string): string {
    return this.escrever(data, { weekday: 'long', day: 'numeric', month: 'long' });
  }

  /** O que o leitor de tela diz em cada quadrado. */
  descrever({ data, dia }: Celula): string {
    const nome = this.nomeDoDia(data);
    const prova = this.provaEm(data);
    if (prova !== undefined) return `${nome}, ${prova ? 'prova de ' + prova : 'dia da prova'}`;
    if (!dia) return nome;
    if (dia.tipo === 'FOLGA') return `${nome}, folga`;
    if (dia.simulado) return `${nome}, ${this.simulado(dia.simulado).titulo}`;
    if (dia.tipo === 'RETA_FINAL') return `${nome}, reta final`;
    if (dia.tipo === 'VESPERA') return `${nome}, véspera da prova`;
    if (dia.temas.length === 0) return `${nome}, sem tema`;
    return `${nome}, ${dia.temas.length === 1 ? '1 tema' : dia.temas.length + ' temas'}`;
  }

  simulado(s: SimuladoDoPlano): SimuladoDescrito {
    return descreverSimulado(this.slug, s);
  }

  /** Palavra curta que cabe no quadrado do dia. */
  etiqueta({ tipo, simulado }: DiaDaAgenda): string {
    if (simulado) return this.simulado(simulado).provaAntiga ? 'Prova antiga' : 'Simulado';
    return tipo === 'FOLGA' ? 'Folga' : tipo === 'RETA_FINAL' ? 'Revisão' : tipo === 'VESPERA' ? 'Véspera' : '';
  }

  abrirMudanca(item: TemaDaAgenda | SimuladoDoPlano): void {
    this.mudando = this.mudando === item ? null : item;
    // Sugere o próximo dia em que há estudo
    this.novaData = this.agenda!.dias.find((d) => d.data > this.escolhido && d.tipo === 'ESTUDO')?.data ?? this.ultimoDia;
  }

  mover(tema: TemaDaAgenda, data: string | null): void {
    const texto = data ? `${tema.titulo} foi para ${this.nomeDoDia(data)}.` : 'O plano voltou a escolher o dia deste tema.';
    this.mudar(this.trilhaService.moverTema(this.slug, tema, data), texto);
  }

  moverSimulado(simulado: SimuladoDoPlano, data: string | null): void {
    const texto = data ? `O simulado foi para ${this.nomeDoDia(data)}.` : 'O plano voltou a escolher o dia do simulado.';
    this.mudar(this.trilhaService.moverSimulado(this.slug, simulado, data), texto);
  }

  jaSei(tema: TemaDaAgenda): void {
    this.mudar(this.trilhaService.pularTema(this.slug, tema.disciplina, tema.tema, true), `${tema.titulo} saiu do plano.`);
  }

  marcarFolga(): void {
    const ate = this.folgaAte > this.escolhido ? this.folgaAte : this.escolhido;
    this.mudar(this.trilhaService.marcarFolga(this.slug, this.escolhido, ate, true), 'Folga marcada. Os temas foram para os outros dias.');
  }

  tirarFolga([de, ate]: [string, string]): void {
    this.mudar(this.trilhaService.marcarFolga(this.slug, de, ate, false), 'A folga saiu, e o plano foi refeito.');
  }

  /** Primeiro e último dia da folga em volta do dia escolhido, de hoje em diante. */
  get folgaToda(): [string, string] {
    const dias = this.agenda!.dias;
    let de = dias.findIndex((d) => d.data === this.escolhido);
    let ate = de;
    while (dias[de - 1]?.tipo === 'FOLGA' && dias[de - 1].data >= this.agenda!.hoje) de--;
    while (dias[ate + 1]?.tipo === 'FOLGA') ate++;
    return [dias[de].data, dias[ate].data];
  }

  private mudar(pedido: Observable<void>, aviso: string): void {
    this.ocupado = true;
    this.erroAoMudar = false;
    this.aviso = '';
    pedido.pipe(
      switchMap(() => this.trilhaService.getAgenda(this.slug)),
      finalize(() => (this.ocupado = false))
    ).subscribe({
      next: (agenda) => {
        this.mudando = null;
        this.mostrar(agenda);
        this.aviso = aviso;
      },
      error: () => (this.erroAoMudar = true)
    });
  }
}
