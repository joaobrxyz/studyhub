import { Component, Injector, OnInit, afterNextRender, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { Observable, finalize } from 'rxjs';
import { UserService } from '../../../profile/services/user-service';
import { PlanoDoDia } from '../../components/plano-do-dia/plano-do-dia';
import { FormPlano } from '../../components/form-plano/form-plano';
import { DisciplinaResumo, NovoPlano, Trilha, TrilhaService } from '../../services/trilha-service';
import { TrilhaCaminho } from '../../components/trilha-caminho/trilha-caminho';
import { buscarTrilhaInfo, ehCurso } from '../../trilhas-info';

interface MateriaNaTela extends DisciplinaResumo {
  tracos: boolean[];
}

interface MateriaDoSemestre extends MateriaNaTela {
  prova?: string;
  quando: string;
  perto: boolean;
}

interface GrupoDisciplinas {
  titulo: string;
  questoes: number;
  itens: MateriaNaTela[];
}

@Component({
  selector: 'app-trilha-resumo',
  standalone: true,
  imports: [CommonModule, FormPlano, PlanoDoDia, RouterModule, TrilhaCaminho],
  templateUrl: './trilha-resumo.html',
  styleUrls: ['../../trilhas.css', './trilha-resumo.css']
})
export class TrilhaResumo implements OnInit {
  private trilhaService = inject(TrilhaService);
  private injector = inject(Injector);
  private userService = inject(UserService);

  readonly slug = inject(ActivatedRoute).snapshot.paramMap.get('slug')!;
  readonly info = buscarTrilhaInfo(this.slug);
  readonly curso = ehCurso(this.slug);
  readonly hoje = TrilhaService.dataLocal();
  trilha: Trilha | null = null;
  /** Matérias escolhidas para o semestre, da prova mais próxima para as sem data. */
  semestre: MateriaDoSemestre[] = [];
  todas = false;
  /** Só tira o selo Premium da revisão de erros de quem já assina. */
  premium = false;
  grupos: GrupoDisciplinas[] = [];
  erro = false;

  salvando = false;
  salvou = false;
  erroData = '';

  private fragmento = inject(ActivatedRoute).snapshot.fragment;

  ngOnInit(): void {
    this.carregar();
  }

  carregar(): void {
    this.erro = false;
    this.trilhaService.getTrilha(this.slug).subscribe({
      next: (trilha) => {
        this.trilha = trilha;
        this.grupos = this.agrupar(trilha.disciplinas);
        this.semestre = this.listarSemestre(trilha);
        if (trilha.semestre) this.userService.getUsuarioLogado().subscribe({ next: (u) => (this.premium = !!u?.premium), error: () => {} });
        // A página só tem o cronograma depois que a trilha carrega
        if (this.fragmento === 'cronograma') {
          afterNextRender(() => document.getElementById('cronograma')?.scrollIntoView({ block: 'center' }), { injector: this.injector });
        }
        this.fragmento = null;
      },
      error: () => (this.erro = true)
    });
  }

  salvarPlano(plano: NovoPlano): void {
    this.gravar(this.trilhaService.salvarPlano(plano), true);
  }

  apagarPlano(): void {
    this.gravar(this.trilhaService.apagarPlano(this.slug), false);
  }

  private gravar(pedido: Observable<void>, avisar: boolean): void {
    this.erroData = '';
    this.salvou = false;
    this.salvando = true;
    pedido.pipe(finalize(() => (this.salvando = false))).subscribe({
      next: () => {
        this.salvou = avisar;
        this.carregar();
      },
      error: () => (this.erroData = 'Não foi possível salvar o plano. Tente de novo.')
    });
  }

  get progresso(): number {
    return this.trilha?.totalQuestoes ? Math.round((this.trilha.respondidas / this.trilha.totalQuestoes) * 100) : 0;
  }

  get taxaAcerto(): number {
    return this.trilha?.respondidas ? Math.round((this.trilha.acertos / this.trilha.respondidas) * 100) : 0;
  }

  private listarSemestre({ semestre, disciplinas }: Trilha): MateriaDoSemestre[] {
    if (!semestre) return [];
    return disciplinas.filter((d) => semestre.materias.includes(d.slug)).map((d) => {
      const prova = semestre.provas[d.slug];
      const dias = prova ? Math.round((Date.parse(prova) - Date.parse(this.hoje)) / 86_400_000) : NaN;
      return {
        ...this.comTracos(d), prova, perto: dias >= 0 && dias <= 14,
        quando: !prova ? 'Prova sem data' : dias < 0 ? 'Prova já feita' : dias === 0 ? 'Prova hoje' : dias === 1 ? 'Prova amanhã' : `Prova em ${dias} dias`
      };
    }).sort((a, b) => this.ordem(a.prova).localeCompare(this.ordem(b.prova)));
  }

  /** As sem data vão depois das marcadas, e as que já passaram, por último. */
  private ordem(prova?: string): string {
    return !prova ? '8' : prova < this.hoje ? '9' + prova : prova;
  }

  private comTracos(d: DisciplinaResumo): MateriaNaTela {
    return { ...d, tracos: Array.from({ length: d.totalTemas }, (_, i) => i < d.temasConcluidos) };
  }

  /** Junta as disciplinas pelo grupo que vem da API, na ordem em que os grupos aparecem. */
  private agrupar(disciplinas: DisciplinaResumo[]): GrupoDisciplinas[] {
    const peso = (itens: DisciplinaResumo[]) => itens.reduce((soma, d) => soma + d.questoesNaProva, 0);
    return [...new Set(disciplinas.map((d) => d.grupo))]
      .map((titulo) => {
        const itens = disciplinas
          .filter((d) => d.grupo === titulo)
          .map((d) => this.comTracos(d));
        return { titulo, itens, questoes: peso(itens) };
      })
      .sort((a, b) => b.questoes - a.questoes);
  }

  get questoesDaProva(): number {
    return this.grupos.reduce((soma, g) => soma + g.questoes, 0);
  }
}
