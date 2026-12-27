import { DOCUMENT } from '@angular/common';
import { Injectable, inject } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';
import { ActivatedRouteSnapshot, RouterStateSnapshot, TitleStrategy } from '@angular/router';
import { SITE } from '../seo/questao-seo';

const TITULO = 'StudyHub: questões, flashcards e plano de estudo para OAB, ENEM e concursos';
const DESCRICAO =
  'Estude para a OAB, o ENEM e concursos com questões de provas anteriores, flashcards, simulados e um plano até o dia da prova. Comece grátis.';

/** Título, descrição e endereço oficial de cada página, para o Google e para links compartilhados. */
@Injectable({ providedIn: 'root' })
export class Cabecalho {
  private title = inject(Title);
  private meta = inject(Meta);
  private document = inject(DOCUMENT);

  definir(titulo: string, descricao: string, caminho: string): void {
    const url = SITE + caminho;

    this.title.setTitle(titulo);
    this.meta.updateTag({ name: 'description', content: descricao });
    this.meta.updateTag({ property: 'og:title', content: titulo });
    this.meta.updateTag({ property: 'og:description', content: descricao });
    this.meta.updateTag({ property: 'og:url', content: url });

    let oficial = this.document.querySelector('link[rel="canonical"]');
    if (!oficial) {
      oficial = this.document.createElement('link');
      oficial.setAttribute('rel', 'canonical');
      this.document.head.appendChild(oficial);
    }
    oficial.setAttribute('href', url);
  }
}

@Injectable()
export class TituloDaPagina extends TitleStrategy {
  private cabecalho = inject(Cabecalho);

  override updateTitle(estado: RouterStateSnapshot): void {
    // A página de questão e a de gabarito escrevem o próprio título, com os dados da prova
    if (this.folha(estado.root).data['tituloProprio']) return;

    const titulo = this.buildTitle(estado);
    const completo = titulo ? `${titulo} | StudyHub` : TITULO;
    const descricao = this.folha(estado.root).data['descricao'] ?? DESCRICAO;

    this.cabecalho.definir(completo, descricao, estado.url.split(/[?#]/)[0]);
  }

  private folha(rota: ActivatedRouteSnapshot): ActivatedRouteSnapshot {
    return rota.firstChild ? this.folha(rota.firstChild) : rota;
  }
}
