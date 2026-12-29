import { Component, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ViewportScroller } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Observable, Subscription, catchError, filter, finalize, forkJoin, of, switchMap } from 'rxjs';
import { Auth } from '../../../../core/services/auth';
import { Medicao } from '../../../../core/services/medicao';
import { Visitante } from '../../../../core/services/visitante';
import { Materia, Semestre, TrilhaService } from '../../services/trilha-service';
import { COR_DO_CURSO, CURSOS, TrilhaInfo } from '../../trilhas-info';

const TODOS = [1, 2, 3, 4, 5, 6, 7];

/**
 * Primeiro a escolha do curso e, depois, das matérias do semestre e da data de cada prova. O curso fica no endereço,
 * para o botão voltar do navegador funcionar. Pública: o visitante salva ao criar a conta.
 */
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
  private tela = inject(ViewportScroller);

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
    const rota = inject(ActivatedRoute);
    const salvos = this.logado ? this.carregarSalvos(rota.snapshot.queryParamMap.has('curso')) : of(null);
    salvos.pipe(switchMap(() => rota.queryParamMap), takeUntilDestroyed()).subscribe((params) => {
      this.tela.scrollToPosition([0, 0]);
      this.abrirCurso(CURSOS.find((c) => c.slug === params.get('curso')));
    });
  }

  /** Quem já tem um semestre vai direto para ele, a não ser que tenha vindo mudar as matérias. */
  private carregarSalvos(veioMudar: boolean): Observable<unknown> {
    this.carregando = true;
    // Sem a resposta, a pessoa só escolhe de novo
    return forkJoin(CURSOS.map((c) => this.trilhaService.getTrilha(c.slug).pipe(catchError(() => of(null))))).pipe(
      filter((trilhas) => {
        trilhas.forEach((t) => {
          if (t?.semestre) this.salvos[t.slug] = t.semestre;
        });
        const comSemestre = Object.keys(this.salvos);
        if (veioMudar || comSemestre.length !== 1) return true;
        this.router.navigate(['/trilhas', comSemestre[0]], { replaceUrl: true });
        return false;
      })
    );
  }

  abrirCurso(curso?: TrilhaInfo): void {
    this.pedido?.unsubscribe();
    this.carregando = false;
    this.curso = curso;
    this.erro = '';
    this.erroMaterias = false;
    this.grupos = [];
    this.materias = [];
    if (!curso) return;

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
