import { CommonModule, ViewportScroller } from '@angular/common';
import { Component, ElementRef, Injector, ViewChild, afterNextRender, inject } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Subscription, finalize } from 'rxjs';
import { Auth } from '../../../../core/services/auth';
import { Medicao } from '../../../../core/services/medicao';
import { Visitante } from '../../../../core/services/visitante';
import { BotaoGoogle } from '../../../auth/components/botao-google/botao-google';
import { FormPlano } from '../../components/form-plano/form-plano';
import { DiaDaPrevia, NovoPlano, PreviaPlano, TrilhaService } from '../../services/trilha-service';
import { TrilhaInfo, buscarTrilhaInfo, descreverSimulado } from '../../trilhas-info';

/** Mais que isto por dia é difícil de cumprir, e a página avisa. */
const TEMAS_DEMAIS = 5;

/** Página pública: mostra a primeira semana de estudos e, para salvar o plano, pede a conta. */
@Component({
  selector: 'app-monte-seu-plano',
  standalone: true,
  imports: [CommonModule, RouterLink, FormPlano, BotaoGoogle],
  templateUrl: './monte-seu-plano.html',
  styleUrls: ['../../trilhas.css', './monte-seu-plano.css']
})
export class MonteSeuPlano {
  private trilhaService = inject(TrilhaService);
  private visitante = inject(Visitante);
  private medicao = inject(Medicao);
  private router = inject(Router);
  private injector = inject(Injector);

  @ViewChild('resultado') private resultado?: ElementRef<HTMLElement>;

  readonly escrever = TrilhaService.escreverData;
  readonly logado = inject(Auth).isLoggedIn();
  /** Endereços como /plano?prova=enem já abrem com a prova escolhida. */
  readonly provaDoEndereco = buscarTrilhaInfo(inject(ActivatedRoute).snapshot.queryParamMap.get('prova'));

  plano: NovoPlano | null = null;
  previa: PreviaPlano | null = null;
  info?: TrilhaInfo = this.provaDoEndereco;
  carregando = false;
  salvando = false;
  erro = '';
  private pedido?: Subscription;

  constructor() {
    inject(ViewportScroller).scrollToPosition([0, 0]);
  }

  montar(plano: NovoPlano): void {
    this.limpar();
    this.carregando = true;
    this.pedido = this.trilhaService.getPreviaDoPlano(plano).pipe(finalize(() => (this.carregando = false))).subscribe({
      next: (previa) => {
        this.plano = plano;
        this.previa = previa;
        this.info = buscarTrilhaInfo(plano.trilha);
        if (!this.logado) this.visitante.guardarPlano(plano);
        this.medicao.evento('plano_montado', { trilha: plano.trilha, dias_por_semana: plano.dias.length, personalizado: plano.minutos || Object.keys(plano.niveis ?? {}).length ? 'sim' : 'nao' });
        afterNextRender(() => this.resultado?.nativeElement.focus(), { injector: this.injector });
      },
      error: () => (this.erro = 'Não foi possível montar o plano. Tente de novo.')
    });
  }

  /** As escolhas mudaram: a semana na tela não vale mais. */
  limpar(): void {
    this.pedido?.unsubscribe();
    this.previa = null;
    this.erro = '';
  }

  salvar(): void {
    this.salvando = true;
    this.erro = '';
    this.trilhaService.salvarPlano(this.plano!).pipe(finalize(() => (this.salvando = false))).subscribe({
      next: () => this.router.navigate(['/dashboard']),
      error: () => (this.erro = 'Não foi possível salvar o plano. Tente de novo.')
    });
  }

  contar(temas: number): string {
    return temas === 1 ? '1 tema' : `${temas} temas`;
  }

  nomeDoDiaSemTema({ tipo, livre }: DiaDaPrevia): string {
    if (tipo === 'SIMULADO') return descreverSimulado(this.previa!.trilha, { parte: 0, retaFinal: true }).titulo;
    if (tipo === 'VESPERA') return 'Véspera da prova, dia leve';
    if (tipo === 'RETA_FINAL') return 'Reta final, só revisão';
    return livre ? 'Dia livre' : 'Dia para revisar';
  }

  get apertado(): boolean {
    return (this.previa?.temasPorDia ?? 0) > TEMAS_DEMAIS;
  }
}
