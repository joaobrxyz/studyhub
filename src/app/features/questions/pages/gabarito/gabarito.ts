import { Component, DestroyRef, OnInit, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CommonModule, ViewportScroller } from '@angular/common';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { EMPTY, catchError, combineLatest, map, switchMap } from 'rxjs';
import { QuestionService } from '../../services/questionService';
import { Cabecalho } from '../../../../core/services/titulo-da-pagina';
import {
  Cor, DiaDaProva, Prova, coresDaProva, descricaoDoGabarito, diasDaProva, idioma, letra, rotaDaInstituicao, rotaDoGabarito, tituloDoGabarito
} from '../../../../core/seo/questao-seo';

/** Gabarito de uma cor de prova, com o link de cada questão. */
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
  private destroyRef = inject(DestroyRef);

  readonly letra = letra;
  readonly idioma = idioma;
  readonly rotaDoGabarito = rotaDoGabarito;
  readonly rotaDaInstituicao = rotaDaInstituicao;

  prova: Prova | null = null;
  cor: Cor = 'azul';
  cores: Cor[] = [];
  dias: DiaDaProva[] = [];
  titulo = '';
  naoEncontrada = false;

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
      this.cores = coresDaProva(prova);
      this.titulo = tituloDoGabarito(prova, cor);
      this.cabecalho.definir(
        `${this.titulo} | StudyHub`, descricaoDoGabarito(prova, cor), rotaDoGabarito(prova.instituicao, prova.ano, cor)
      );
    });
  }
}
