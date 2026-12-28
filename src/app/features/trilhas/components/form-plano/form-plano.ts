import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Subscription } from 'rxjs';
import { Materia, Nivel, NovoPlano, TrilhaService } from '../../services/trilha-service';
import { DataDeProva, TRILHAS, buscarTrilhaInfo } from '../../trilhas-info';

const TODOS = [1, 2, 3, 4, 5, 6, 7];
/** Tempo de um dia sem resposta quando outro dia tem: dá um tema. */
const TEMPO_PADRAO = 45;
let proximoId = 0;

/** Prova, data e dias de estudo e, para quem quiser, tempo por dia e nível em cada matéria. Com [trilha], a prova já está definida e só pede o resto. */
@Component({
  selector: 'app-form-plano',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './form-plano.html',
  styleUrl: './form-plano.css'
})
export class FormPlano implements OnChanges {
  @Input() trilha = '';
  /** Mostra a lista de provas mesmo com uma já escolhida em [trilha]. */
  @Input() escolherTrilha = false;
  @Input() dataProva: string | null = null;
  @Input() dias: number[] | null | undefined;
  @Input() minutos: number[] | null | undefined;
  @Input() niveis: Record<string, Nivel> | undefined;
  @Input() textoBotao = 'Criar plano';
  @Input() ocupado = false;
  @Output() enviar = new EventEmitter<NovoPlano>();
  /** Alguma escolha mudou depois do último envio. */
  @Output() mudou = new EventEmitter<void>();

  private trilhaService = inject(TrilhaService);

  readonly id = `plano-${proximoId++}`;
  readonly trilhas = TRILHAS;
  readonly dataMinima = TrilhaService.dataLocal(1);
  readonly dataMaxima = TrilhaService.dataLocal(5 * 365);
  readonly semana = [
    { numero: 1, curto: 'Seg', nome: 'Segunda' },
    { numero: 2, curto: 'Ter', nome: 'Terça' },
    { numero: 3, curto: 'Qua', nome: 'Quarta' },
    { numero: 4, curto: 'Qui', nome: 'Quinta' },
    { numero: 5, curto: 'Sex', nome: 'Sexta' },
    { numero: 6, curto: 'Sáb', nome: 'Sábado' },
    { numero: 7, curto: 'Dom', nome: 'Domingo' }
  ];

  readonly tempos = [
    { minutos: 30, texto: '30 min' },
    { minutos: 60, texto: '1 hora' },
    { minutos: 90, texto: '1h30' },
    { minutos: 120, texto: '2 horas' },
    { minutos: 180, texto: '3 horas' },
    { minutos: 240, texto: '4 horas' },
    { minutos: 360, texto: '6 horas' }
  ];
  readonly opcoesDeNivel: { valor: Nivel; texto: string }[] = [
    { valor: 'FRACO', texto: 'Vou mal' },
    { valor: 'MEDIO', texto: 'Mais ou menos' },
    { valor: 'BOM', texto: 'Vou bem' },
    { valor: 'PULAR', texto: 'Não estudar' }
  ];

  personalizar = false;
  /** Minutos por dia da semana; 0 quando a pessoa não informou. */
  tempo: Record<number, number> = {};
  nivel: Record<string, Nivel> = {};
  grupos: { titulo: string; materias: Materia[] }[] = [];
  erroMaterias = false;
  private pedido?: Subscription;

  trilhaFixa = false;
  slug = '';
  datas: DataDeProva[] = [];
  /** Data escolhida na lista, ou "outra" para digitar. */
  opcao = '';
  dataDigitada = '';
  escolhidos = new Set(TODOS);
  erro = '';

  ngOnChanges(mudancas: SimpleChanges): void {
    if (mudancas['trilha']) {
      this.trilhaFixa = !!this.trilha && !this.escolherTrilha;
      this.slug = this.trilha;
      this.listarDatas();
    }
    if (mudancas['dataProva'] && this.dataProva) this.usarData(this.dataProva);
    if (mudancas['minutos']) this.tempo = Object.fromEntries((this.minutos ?? []).map((m, i) => [i + 1, m === TEMPO_PADRAO ? 0 : m]));
    if (mudancas['niveis']) {
      const pedidas = { ...this.niveis };
      this.nivel = { ...Object.fromEntries(Object.keys(this.nivel).map((m) => [m, 'MEDIO' as Nivel])), ...pedidas };
    }
    if (mudancas['dias']) this.escolhidos = new Set(this.dias?.length ? this.dias : TODOS);
  }

  trocarTrilha(): void {
    this.listarDatas();
    this.nivel = {};
    this.grupos = [];
    if (this.personalizar) this.carregarMaterias();
    this.avisarMudanca();
  }

  abrirPersonalizar(): void {
    this.personalizar = !this.personalizar;
    if (this.personalizar && this.grupos.length === 0) this.carregarMaterias();
  }

  carregarMaterias(): void {
    this.pedido?.unsubscribe();
    this.erroMaterias = false;
    if (!this.slug) return;
    this.pedido = this.trilhaService.getMaterias(this.slug).subscribe({
      next: (materias) => {
        for (const m of materias) this.nivel[m.slug] ??= 'MEDIO';
        this.grupos = [...new Set(materias.map((m) => m.grupo))]
          .map((titulo) => ({ titulo, materias: materias.filter((m) => m.grupo === titulo) }));
      },
      error: () => (this.erroMaterias = true)
    });
  }

  get diasEscolhidos() {
    return this.semana.filter((d) => this.escolhidos.has(d.numero));
  }

  /** O que já foi personalizado, para aparecer com a parte fechada. */
  get resumo(): string {
    const niveis = Object.values(this.nivel);
    const partes = [
      this.temTempo ? 'tempo por dia' : '',
      this.contar(niveis.filter((n) => n === 'FRACO').length, 'matéria difícil', 'matérias difíceis'),
      this.contar(niveis.filter((n) => n === 'BOM').length, 'matéria fácil', 'matérias fáceis'),
      this.contar(niveis.filter((n) => n === 'PULAR').length, 'matéria fora', 'matérias fora')
    ].filter(Boolean);
    return partes.join(', ');
  }

  private contar(n: number, um: string, varios: string): string {
    return n === 0 ? '' : `${n} ${n === 1 ? um : varios}`;
  }

  private get temTempo(): boolean {
    return this.diasEscolhidos.some((d) => this.tempo[d.numero] > 0);
  }

  alternar(dia: number): void {
    if (!this.escolhidos.delete(dia)) this.escolhidos.add(dia);
    this.avisarMudanca();
  }

  avisarMudanca(): void {
    this.erro = '';
    this.mudou.emit();
  }

  get data(): string {
    return this.opcao === 'outra' ? this.dataDigitada : this.opcao;
  }

  get aviso(): string | undefined {
    return this.datas.find((d) => d.data === this.opcao)?.aviso;
  }

  confirmar(): void {
    this.erro = !this.slug ? 'Escolha a prova.'
      : !this.data ? 'Informe a data da prova.'
      : this.data < this.dataMinima ? 'Escolha uma data a partir de amanhã.'
      : this.data > this.dataMaxima ? 'Escolha uma data nos próximos 5 anos.'
      : this.escolhidos.size === 0 ? 'Escolha pelo menos um dia da semana.'
      : this.semMaterias ? 'Deixe pelo menos uma matéria no plano.'
      : '';
    if (this.erro) return;
    this.enviar.emit({
      trilha: this.slug,
      dataProva: this.data,
      dias: TODOS.filter((d) => this.escolhidos.has(d)),
      minutos: this.temTempo ? TODOS.map((d) => (this.escolhidos.has(d) ? this.tempo[d] || TEMPO_PADRAO : 0)) : null,
      niveis: Object.fromEntries(Object.entries(this.nivel).filter(([, n]) => n !== 'MEDIO'))
    });
  }

  private get semMaterias(): boolean {
    const materias = this.grupos.flatMap((g) => g.materias);
    return materias.length > 0 && materias.every((m) => this.nivel[m.slug] === 'PULAR');
  }

  /** "10/01/2027" a partir de "2027-01-10". */
  formatar(data: string): string {
    return data.split('-').reverse().join('/');
  }

  private listarDatas(): void {
    this.datas = (buscarTrilhaInfo(this.slug)?.datas ?? []).filter((d) => d.data >= this.dataMinima);
    this.opcao = this.datas[0]?.data ?? 'outra';
    if (this.dataProva && this.trilhaFixa) this.usarData(this.dataProva);
  }

  private usarData(data: string): void {
    const naLista = this.datas.some((d) => d.data === data);
    this.opcao = naLista ? data : 'outra';
    this.dataDigitada = naLista ? '' : data;
  }
}
