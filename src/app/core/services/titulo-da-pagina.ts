import { DOCUMENT } from '@angular/common';
import { Injectable, inject } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';
import { ActivatedRouteSnapshot, RouterStateSnapshot, TitleStrategy } from '@angular/router';

const SITE = 'https://studyhub.com.br';
const TITULO = 'StudyHub: questões, flashcards e plano de estudo para OAB, ENEM e concursos';
const DESCRICAO =
  'Estude para a OAB, o ENEM e concursos com questões de provas anteriores, flashcards, simulados e um plano até o dia da prova. Comece grátis.';

/** Título, descrição e endereço oficial de cada página, para o Google e para links compartilhados. */
@Injectable()
export class TituloDaPagina extends TitleStrategy {
  private title = inject(Title);
  private meta = inject(Meta);
  private document = inject(DOCUMENT);

  override updateTitle(estado: RouterStateSnapshot): void {
    const titulo = this.buildTitle(estado);
    const completo = titulo ? `${titulo} | StudyHub` : TITULO;
    const descricao = this.folha(estado.root).data['descricao'] ?? DESCRICAO;
    const url = SITE + estado.url.split(/[?#]/)[0];

    this.title.setTitle(completo);
    this.meta.updateTag({ name: 'description', content: descricao });
    this.meta.updateTag({ property: 'og:title', content: completo });
    this.meta.updateTag({ property: 'og:description', content: descricao });
    this.meta.updateTag({ property: 'og:url', content: url });
    this.document.querySelector('link[rel="canonical"]')?.setAttribute('href', url);
  }

  private folha(rota: ActivatedRouteSnapshot): ActivatedRouteSnapshot {
    return rota.firstChild ? this.folha(rota.firstChild) : rota;
  }
}
