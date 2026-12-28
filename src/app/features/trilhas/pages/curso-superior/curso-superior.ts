import { Component, inject } from '@angular/core';
import { ViewportScroller } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Subscription, catchError, finalize, forkJoin, of } from 'rxjs';
import { Auth } from '../../../../core/services/auth';
import { Medicao } from '../../../../core/services/medicao';
import { Visitante } from '../../../../core/services/visitante';
import { Materia, Semestre, TrilhaService } from '../../services/trilha-service';
import { COR_DO_CURSO, CURSOS, TrilhaInfo } from '../../trilhas-info';

const TODOS = [1, 2, 3, 4, 5, 6, 7];

/** Escolha do curso, das matérias do semestre e da data de cada prova. Pública: o visitante salva ao criar a conta. */
@Component({
  selector: 'app-curso-superior',
  standalone: true,
  imports: [FormsModule, RouterLink],
  templateUrl: './curso-superior.html',
  styleUrls: ['../../trilhas.css', './curso-superior.css']
})
export class CursoSuperior {
  private trilhaService = inject(TrilhaService);
  private visitante = inject(Visitante);
  private medicao = inject(Medicao);
  private router = inject(Router);

  readonly logado = inject(Auth).isLoggedIn();
  readonly cursos = CURSOS;
  readonly cor = COR_DO_CURSO;
  readonly hoje = TrilhaService.dataLocal();
  readonly dataMaxima = TrilhaService.dataLocal(365);
  readonly semana = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];

  curso?: TrilhaInfo;
  grupos: { titulo: string; materias: Materia[] }[] = [];
  private materias: Materia[] = [];
  escolhidas = new Set<string>();
  provas: Record<string, string> = {};
  dias = new Set(TODOS);

  carregando = false;
  erroMaterias = false;
  salvando = false;
  erro = '';
  /** Semestre já salvo de cada curso, para editar. */
  private salvos: Record<string, Semestre> = {};
  private pedido?: Subscription;

  constructor() {
    inject(ViewportScroller).scrollToPosition([0, 0]);
    const pedido = CURSOS.find((c) => c.slug === inject(ActivatedRoute).snapshot.queryParamMap.get('curso'));
    if (this.logado) this.carregarSalvos(pedido);
    else if (pedido) this.escolherCurso(pedido);
  }

  private carregarSalvos(pedido?: TrilhaInfo): void {
    this.carregando = true;
    // Sem a resposta, a pessoa só escolhe de novo
    forkJoin(CURSOS.map((c) => this.trilhaService.getTrilha(c.slug).pipe(catchError(() => of(null))))).subscribe((trilhas) => {
      this.carregando = false;
      trilhas.forEach((t) => {
        if (t?.semestre) this.salvos[t.slug] = t.semestre;
      });
      const comSemestre = Object.keys(this.salvos);
      if (pedido) this.escolherCurso(pedido);
      else if (comSemestre.length === 1) this.router.navigate(['/trilhas', comSemestre[0]], { replaceUrl: true });
    });
  }

  escolherCurso(curso: TrilhaInfo): void {
    this.pedido?.unsubscribe();
    this.curso = curso;
    this.erro = '';
    this.erroMaterias = false;
    this.grupos = [];
    const salvo = this.salvos[curso.slug];
    this.escolhidas = new Set(salvo?.materias);
    this.provas = { ...salvo?.provas };
    this.dias = new Set(salvo?.dias?.length ? salvo.dias : TODOS);
    this.carregando = true;
    this.pedido = this.trilhaService.getMaterias(curso.slug).pipe(finalize(() => (this.carregando = false))).subscribe({
      next: (materias) => {
        this.materias = materias;
        this.grupos = [...new Set(materias.map((m) => m.grupo))]
          .map((titulo) => ({ titulo, materias: materias.filter((m) => m.grupo === titulo) }));
      },
      error: () => (this.erroMaterias = true)
    });
  }

  alternar(lista: Set<string | number>, item: string | number): void {
    this.erro = '';
    if (!lista.delete(item)) lista.add(item);
  }

  get doSemestre(): Materia[] {
    return this.materias.filter((m) => this.escolhidas.has(m.slug));
  }

  get total(): string {
    const materias = this.doSemestre;
    const temas = materias.reduce((soma, m) => soma + m.totalTemas, 0);
    return `${materias.length === 1 ? '1 matéria' : materias.length + ' matérias'}, ${temas === 1 ? '1 tema' : temas + ' temas'}`;
  }

  salvar(): void {
    const materias = this.doSemestre.map((m) => m.slug);
    const provas = Object.fromEntries(materias.filter((m) => this.provas[m]).map((m) => [m, this.provas[m]]));
    this.erro = materias.length === 0 ? 'Escolha pelo menos uma matéria.'
      : this.dias.size === 0 ? 'Escolha pelo menos um dia da semana.'
      : Object.values(provas).some((d) => d > this.dataMaxima) ? 'Escolha datas nos próximos 12 meses.'
      : materias.every((m) => provas[m] && provas[m] <= this.hoje) ? 'Pelo menos uma prova precisa ser depois de hoje.'
      : '';
    if (this.erro) return;

    const trilha = this.curso!.slug;
    const semestre = { trilha, materias, provas, dias: TODOS.filter((d) => this.dias.has(d)) };
    this.medicao.evento('semestre_montado', { trilha, materias: materias.length, com_data: Object.keys(provas).length });
    if (!this.logado) {
      this.visitante.guardarPlano(semestre);
      this.router.navigate(['/auth/register'], { queryParams: { voltar: `/trilhas/${trilha}` } });
      return;
    }
    this.salvando = true;
    this.trilhaService.salvarSemestre(semestre).pipe(finalize(() => (this.salvando = false))).subscribe({
      next: () => this.router.navigate(['/trilhas', trilha]),
      error: () => (this.erro = 'Não foi possível salvar o semestre. Tente de novo.')
    });
  }
}
