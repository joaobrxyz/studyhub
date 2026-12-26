import { Component, Input, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { PlanoDoDia as Plano, TemaDoDia, TrilhaService } from '../../services/trilha-service';
import { TRILHAS, TrilhaInfo, buscarTrilhaInfo } from '../../trilhas-info';

interface PlanoNaTela extends Plano {
  info?: TrilhaInfo;
  /** Próximo tema a estudar hoje. */
  proximo?: TemaDoDia;
  /** Temas da meta que não couberam na lista. */
  restantes: number;
  meta: string;
}

/** O que estudar hoje nas trilhas com data de prova, para o Dashboard. Sem nenhuma, pede a data. */
@Component({
  selector: 'app-plano-do-dia',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './plano-do-dia.html',
  styleUrl: './plano-do-dia.css'
})
export class PlanoDoDia implements OnInit {
  @Input() premium = false;

  private trilhaService = inject(TrilhaService);

  readonly trilhas = TRILHAS;
  planos: PlanoNaTela[] | null = null;
  erro = false;

  readonly dataMinima = TrilhaService.dataLocal(1);
  trilha = '';
  dataProva = '';
  criando = false;
  erroAoCriar = '';

  ngOnInit(): void {
    this.carregar();
  }

  carregar(): void {
    this.erro = false;
    this.trilhaService.getPlanoDoDia().subscribe({
      next: (planos) => (this.planos = planos.map((p) => this.preparar(p))),
      error: () => (this.erro = true)
    });
  }

  criar(): void {
    this.erroAoCriar = '';
    if (this.dataProva < this.dataMinima) {
      this.erroAoCriar = 'Escolha uma data a partir de amanhã.';
      return;
    }
    this.criando = true;
    this.trilhaService.salvarDataProva(this.trilha, this.dataProva).subscribe({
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
      meta: this.descreverMeta(plano)
    };
  }

  private descreverMeta({ metaTemas, temasFeitos }: Plano): string {
    if (metaTemas === 0) return 'Você concluiu todos os temas';
    if (temasFeitos >= metaTemas) return 'Plano de hoje concluído';
    if (temasFeitos > 0) return `${temasFeitos} de ${metaTemas} temas feitos`;
    return metaTemas === 1 ? '1 tema para estudar' : `${metaTemas} temas para estudar`;
  }
}
