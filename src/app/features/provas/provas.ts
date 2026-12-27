import { Component, inject } from '@angular/core';
import { AsyncPipe, NgIf, NgFor, ViewportScroller } from '@angular/common';
import { RouterModule } from '@angular/router';
import { catchError, of, tap } from 'rxjs';
import { QuestionService } from '../questions/services/questionService';
import { Cabecalho } from '../../core/services/titulo-da-pagina';
import { ProvasDoSite, descricaoDasProvas, rotaDoGabarito, tituloDasProvas } from '../../core/seo/questao-seo';

/** Aba Provas: o ano e a cor de cada prova que tem gabarito no site. */
@Component({
  selector: 'app-provas',
  standalone: true,
  imports: [AsyncPipe, NgIf, NgFor, RouterModule],
  templateUrl: './provas.html',
  styleUrls: ['./provas.css']
})
export class Provas {
  private cabecalho = inject(Cabecalho);

  readonly tituloDasProvas = tituloDasProvas;
  readonly rotaDoGabarito = rotaDoGabarito;

  readonly provas$ = inject(QuestionService).getProvas().pipe(
    tap((provas) => this.cabecalho.definir(`${tituloDasProvas(provas)} | StudyHub`, descricaoDasProvas(provas), '/provas')),
    catchError(() => of([] as ProvasDoSite[]))
  );

  constructor() {
    inject(ViewportScroller).scrollToPosition([0, 0]);
  }
}
