import { Component, DestroyRef, OnInit, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CommonModule, ViewportScroller } from '@angular/common';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import Swal from 'sweetalert2';
import { EMPTY, catchError, combineLatest, map, switchMap } from 'rxjs';
import { Auth } from '../../../../core/services/auth';
import { TrilhaService } from '../../../trilhas/services/trilha-service';
import { QuestionService } from '../../services/questionService';
import { Cabecalho } from '../../../../core/services/titulo-da-pagina';
import {
  Cor, DiaDaProva, Prova, coresDaProva, daInstituicao, descricaoDoGabarito, diasDaProva, edicao, idioma, letra, nomeDaProva, rotaDaInstituicao, rotaDoGabarito, tituloDoGabarito
} from '../../../../core/seo/questao-seo';

/** Página de uma cor de prova: fazer a prova, ver as respostas ou abrir uma questão. */
@Component({
  selector: 'app-gabarito',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './gabarito.html',
  styleUrls: ['./gabarito.css']
})
export class Gabarito implements OnInit {
  private route = inject(ActivatedRoute);
  private questionService = inject(QuestionService);
  private cabecalho = inject(Cabecalho);
  private scroller = inject(ViewportScroller);
  private router = inject(Router);
  private auth = inject(Auth);
  private trilhaService = inject(TrilhaService);
  private destroyRef = inject(DestroyRef);

  readonly letra = letra;
  readonly idioma = idioma;
  readonly edicao = edicao;
  readonly nomeDaProva = nomeDaProva;
  readonly daInstituicao = daInstituicao;
  readonly rotaDoGabarito = rotaDoGabarito;
  readonly rotaDaInstituicao = rotaDaInstituicao;

  prova: Prova | null = null;
  cor: Cor = 'azul';
  cores: Cor[] = [];
  dias: DiaDaProva[] = [];
  titulo = '';
  naoEncontrada = false;
  /** Questões com a resposta à mostra. */
  visiveis = new Set<string>();
  /** Dia da prova que está sendo criada. */
  criando: number | null = null;

  ngOnInit(): void {
    combineLatest([this.route.paramMap, this.route.data]).pipe(
      switchMap(([p, dados]) => {
        this.naoEncontrada = false;
        this.scroller.scrollToPosition([0, 0]);
        return this.questionService.getProva(p.get('instituicao')!, p.get('ano')!).pipe(
          map((prova) => ({ prova, cor: dados['cor'] as Cor })),
          catchError(() => {
            this.naoEncontrada = true;
            this.prova = null;
            return EMPTY;
          })
        );
      }),
      takeUntilDestroyed(this.destroyRef)
    ).subscribe(({ prova, cor }) => {
      this.dias = diasDaProva(prova, cor);
      this.naoEncontrada = !this.dias.length;
      this.prova = this.naoEncontrada ? null : prova;
      this.cor = cor;
      this.visiveis.clear();
      this.cores = coresDaProva(prova);
      this.titulo = tituloDoGabarito(prova, cor);
      this.cabecalho.definir(
        `${this.titulo} | StudyHub`, descricaoDoGabarito(prova, cor), rotaDoGabarito(prova.instituicao, prova.ano, cor)
      );
    });
  }

  todasVisiveis(dia: DiaDaProva): boolean {
    return dia.questoes.every((q) => this.visiveis.has(q.slug));
  }

  alternarTodas(dia: DiaDaProva): void {
    const mostrar = !this.todasVisiveis(dia);
    dia.questoes.forEach((q) => (mostrar ? this.visiveis.add(q.slug) : this.visiveis.delete(q.slug)));
  }

  realizar(dia: DiaDaProva): void {
    if (!this.auth.isLoggedIn()) {
      this.router.navigate(['/auth/login'], { queryParams: { voltar: this.router.url } });
      return;
    }

    const regras = `São ${dia.total} questões em ${dia.tempo}, com a correção só no fim. Você pode parar e voltar por Meus Simulados. `
      + 'Sem Premium, são 2 provas por mês, contando os simulados automáticos.';
    Swal.fire({
      title: `${nomeDaProva(this.prova!)}, ${dia.titulo.toLowerCase()}`,
      text: regras,
      ...(dia.temLingua && {
        input: 'radio' as const,
        inputLabel: 'Língua estrangeira',
        inputOptions: { ingles: 'Inglês', espanhol: 'Espanhol' },
        inputValue: 'ingles'
      }),
      showCancelButton: true,
      confirmButtonText: 'Começar prova',
      cancelButtonText: 'Agora não',
      confirmButtonColor: '#0d6efd',
      reverseButtons: true
    }).then((r) => {
      if (r.isConfirmed) this.criar(dia, dia.temLingua ? r.value : null);
    });
  }

  private criar(dia: DiaDaProva, lingua: string | null): void {
    const { instituicao, ano } = this.prova!;
    const trilha = instituicao.toLowerCase();
    this.criando = dia.numero;
    this.trilhaService.gerarProvaReal(trilha, { ano: Number.parseInt(ano), cor: this.cor, dia: dia.numero, ...(lingua && { idioma: lingua }) }).subscribe({
      next: ({ id }) => this.router.navigate(['/trilhas', trilha, 'simulado', id]),
      error: (err) => {
        this.criando = null;
        if (err.status === 429) this.avisarLimite();
        else if (err.status !== 401) Swal.fire('Não foi possível abrir a prova', 'Tente de novo em instantes.', 'error');
      }
    });
  }

  private avisarLimite(): void {
    Swal.fire({
      title: 'Você já usou as 2 provas gratuitas deste mês',
      text: 'Com o Premium, você faz quantas quiser. As que você já começou continuam em Meus Simulados.',
      icon: 'info',
      showCancelButton: true,
      confirmButtonText: 'Conhecer o Premium',
      cancelButtonText: 'Agora não',
      confirmButtonColor: '#0d6efd',
      reverseButtons: true
    }).then((r) => {
      if (r.isConfirmed) this.router.navigate(['/premium']);
    });
  }
}
