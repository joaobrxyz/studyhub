import { Component, Input, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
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

/** O que estudar hoje nas trilhas do aluno, para o Dashboard. */
@Component({
  selector: 'app-plano-do-dia',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './plano-do-dia.html',
  styleUrl: './plano-do-dia.css'
})
export class PlanoDoDia implements OnInit {
  @Input() premium = false;

  private trilhaService = inject(TrilhaService);

  readonly trilhas = TRILHAS;
  planos: PlanoNaTela[] | null = null;
  erro = false;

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
