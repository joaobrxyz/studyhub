import { Component, inject } from '@angular/core';
import { AsyncPipe, NgIf, NgFor, ViewportScroller } from '@angular/common';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { catchError, combineLatest, map, of, tap } from 'rxjs';
import { QuestionService } from '../questions/services/questionService';
import { Cabecalho } from '../../core/services/titulo-da-pagina';
import {
  ProvasDoSite, TITULO_DAS_PROVAS, anosDaInstituicao, descricaoDaInstituicao, descricaoDasProvas, edicao, nomeDaCor,
  nomeDaProva, rotaDaInstituicao, rotaDoGabarito, tituloDaInstituicao
} from '../../core/seo/questao-seo';

/** Aba Provas: em /provas, as instituições. Em /provas/enem, os anos (ou exames, na OAB) e as cores. */
@Component({
  selector: 'app-provas',
  standalone: true,
  imports: [AsyncPipe, NgIf, NgFor, RouterModule],
  templateUrl: './provas.html',
  styleUrls: ['./provas.css']
})
export class Provas {
  private cabecalho = inject(Cabecalho);
  private scroller = inject(ViewportScroller);

  readonly TITULO_DAS_PROVAS = TITULO_DAS_PROVAS;
  readonly edicao = edicao;
  readonly nomeDaCor = nomeDaCor;
  readonly nomeDaProva = nomeDaProva;
  readonly anosDaInstituicao = anosDaInstituicao;
  readonly tituloDaInstituicao = tituloDaInstituicao;
  readonly rotaDaInstituicao = rotaDaInstituicao;
  readonly rotaDoGabarito = rotaDoGabarito;

  readonly tela$ = combineLatest([
    inject(ActivatedRoute).paramMap,
    inject(QuestionService).getProvas().pipe(catchError(() => of([] as ProvasDoSite[])))
  ]).pipe(
    map(([p, provas]) => {
      const nome = p.get('instituicao');
      return { nome, provas, escolhida: provas.find((x) => x.instituicao.toLowerCase() === nome) };
    }),
    tap(({ nome, provas, escolhida }) => {
      this.scroller.scrollToPosition([0, 0]);
      if (escolhida) {
        this.cabecalho.definir(
          `${tituloDaInstituicao(escolhida)} | StudyHub`, descricaoDaInstituicao(escolhida), rotaDaInstituicao(escolhida.instituicao)
        );
      } else if (!nome && provas.length) {
        this.cabecalho.definir(`${TITULO_DAS_PROVAS} | StudyHub`, descricaoDasProvas(provas), '/provas');
      }
    })
  );
}
