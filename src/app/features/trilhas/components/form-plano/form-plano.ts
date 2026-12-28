import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NovoPlano, TrilhaService } from '../../services/trilha-service';
import { DataDeProva, TRILHAS, buscarTrilhaInfo } from '../../trilhas-info';

const TODOS = [1, 2, 3, 4, 5, 6, 7];
let proximoId = 0;

/** Prova, data e dias de estudo. Com [trilha], a prova já está definida e só pede o resto. */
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
  @Input() textoBotao = 'Criar plano';
  @Input() ocupado = false;
  @Output() enviar = new EventEmitter<NovoPlano>();
  /** Alguma escolha mudou depois do último envio. */
  @Output() mudou = new EventEmitter<void>();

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
    if (mudancas['dias']) this.escolhidos = new Set(this.dias?.length ? this.dias : TODOS);
  }

  trocarTrilha(): void {
    this.listarDatas();
    this.avisarMudanca();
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
      : '';
    if (!this.erro) this.enviar.emit({ trilha: this.slug, dataProva: this.data, dias: TODOS.filter((d) => this.escolhidos.has(d)) });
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
