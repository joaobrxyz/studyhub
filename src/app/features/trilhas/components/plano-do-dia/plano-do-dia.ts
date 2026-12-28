import { Component, Input, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { NovoPlano, PlanoDoDia as Plano, TemaDoDia, TrilhaService } from '../../services/trilha-service';
import { FormPlano } from '../form-plano/form-plano';
import { TrilhaInfo, SimuladoDescrito, buscarTrilhaInfo, descreverSimulado } from '../../trilhas-info';

interface PlanoNaTela extends Plano {
  info?: TrilhaInfo;
  /** Próximo tema a estudar hoje. */
  proximo?: TemaDoDia;
  /** Temas da meta que não couberam na lista. */
  restantes: number;
  meta: string;
  /** Em dia livre, quando voltam os temas. */
  volta?: string;
  prazo: string;
  /** Título, endereço e explicação do simulado de hoje ou do que ficou para trás. */
  prova?: SimuladoDescrito & { detalhe: string };
  /** O que o último simulado mudou, em uma frase. */
  mudanca?: string;
}

/** O que estudar hoje nas trilhas com data de prova, para o Dashboard. Sem nenhuma, pede a data. */
@Component({
  selector: 'app-plano-do-dia',
  standalone: true,
  imports: [CommonModule, FormPlano, RouterLink],
  templateUrl: './plano-do-dia.html',
  styleUrl: './plano-do-dia.css'
})
export class PlanoDoDia implements OnInit {
  @Input() premium = false;
  /** Mostra só o plano desta trilha. */
  @Input() trilha = '';

  private trilhaService = inject(TrilhaService);

  planos: PlanoNaTela[] | null = null;
  erro = false;

  criando = false;
  erroAoCriar = '';

  ngOnInit(): void {
    this.carregar();
  }

  carregar(): void {
    this.erro = false;
    this.trilhaService.getPlanoDoDia().subscribe({
      next: (planos) => (this.planos = planos.filter((p) => !this.trilha || p.trilha === this.trilha).map((p) => this.preparar(p))),
      error: () => (this.erro = true)
    });
  }

  criar(plano: NovoPlano): void {
    this.erroAoCriar = '';
    this.criando = true;
    this.trilhaService.salvarPlano(plano).subscribe({
      next: () => {
        this.criando = false;
        this.planos = null;
        this.carregar();
      },
      error: () => {
        this.criando = false;
        this.erroAoCriar = 'Não foi possível criar o plano. Tente de novo.';
      }
    });
  }

  private preparar(plano: Plano): PlanoNaTela {
    return {
      ...plano,
      info: buscarTrilhaInfo(plano.trilha),
      proximo: plano.temas.find((t) => !t.feito),
      restantes: plano.metaTemas - plano.temas.length,
      meta: this.descreverMeta(plano),
      volta: plano.proximoDia ? TrilhaService.escreverData(plano.proximoDia, { weekday: 'long', day: 'numeric', month: 'long' }) : undefined,
      prazo: this.descreverPrazo(plano),
      prova: this.descreverProva(plano),
      mudanca: this.descreverMudanca(plano)
    };
  }

  private descreverPrazo({ diasParaProva, tipo, semestre, proximaProva }: Plano): string {
    if (semestre) {
      if (!proximaProva) return 'Você ainda não marcou a data das provas.';
      const dias = Math.round((Date.parse(proximaProva.data) - Date.parse(TrilhaService.dataLocal())) / 86_400_000);
      const quando = dias === 0 ? 'hoje' : dias === 1 ? 'amanhã' : `em ${dias} dias`;
      return `Próxima prova: ${proximaProva.materia}, ${quando}.`;
    }
    if (diasParaProva > 1) return `Faltam ${diasParaProva} dias para a prova.`;
    return tipo === 'VESPERA' ? 'Você já fez a sua parte.' : 'A prova é amanhã.';
  }

  private descreverProva({ trilha, simulado, tipo }: Plano): PlanoNaTela['prova'] {
    if (!simulado) return undefined;
    const detalhe = simulado.feito ? 'Agora veja as questões que você errou'
      : tipo !== 'SIMULADO' && simulado.dia < TrilhaService.dataLocal() ? `Ficou de ${TrilhaService.escreverData(simulado.dia, { weekday: 'long', day: 'numeric', month: 'long' })}. Ainda dá para fazer`
      : simulado.retaFinal ? 'Faça com o tempo da prova, de uma vez só' : 'O resultado ajusta a ordem das matérias no plano';
    return { ...descreverSimulado(trilha, simulado), detalhe };
  }

  private descreverMudanca({ ajuste }: Plano): string | undefined {
    if (!ajuste) return undefined;
    const listar = (nomes: string[]) => new Intl.ListFormat('pt-BR').format(nomes.length > 3 ? [...nomes.slice(0, 2), `mais ${nomes.length - 2}`] : nomes);
    const partes = [];
    if (ajuste.antes.length) partes.push(`${listar(ajuste.antes)} ${ajuste.antes.length === 1 ? 'vem' : 'vêm'} antes`);
    if (ajuste.depois.length) partes.push(`${listar(ajuste.depois)} ${ajuste.depois.length === 1 ? 'fica' : 'ficam'} para depois`);
    return `${partes.join(', e ')}.`;
  }

  private descreverMeta({ metaTemas, temasFeitos, proximoDia, tipo, simulado, trilha }: Plano): string {
    if (metaTemas === 0) {
      if (tipo === 'SIMULADO') return simulado?.feito ? 'Simulado de hoje concluído' : simulado && descreverSimulado(trilha, simulado).provaAntiga ? 'Hoje é dia de prova antiga' : 'Hoje é dia de simulado';
      if (tipo === 'VESPERA') return 'Descanse, a prova é amanhã';
      if (tipo === 'RETA_FINAL') return 'Reta final: hoje é só revisar';
      if (tipo === 'LIVRE' || tipo === 'FOLGA') return 'Hoje é seu dia livre';
    }
    if (metaTemas === 0 && proximoDia) return 'Hoje é seu dia livre';
    if (metaTemas === 0) return 'Você concluiu todos os temas';
    if (temasFeitos >= metaTemas) return 'Plano de hoje concluído';
    if (temasFeitos > 0) return `${temasFeitos} de ${metaTemas} temas feitos`;
    return metaTemas === 1 ? '1 tema para estudar' : `${metaTemas} temas para estudar`;
  }
}
