import { Component, OnInit, inject } from '@angular/core';
import { ViewportScroller } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { ATUALIZADO_EM, DOCUMENTOS, EMAIL } from './documentos';

/** Termos de Uso, Política de Privacidade e Cookies. O texto fica em documentos.ts. */
@Component({
  selector: 'app-legal',
  imports: [RouterLink],
  template: `
    <article class="container">
      <h1>{{ documento.titulo }}</h1>
      <p class="data">Atualizado em {{ atualizadoEm }}</p>
      @for (s of documento.secoes; track s.titulo) {
        <h2>{{ s.titulo }}</h2>
        @for (p of s.paragrafos ?? []; track p) { <p>{{ p }}</p> }
        @if (s.itens) {
          <ul>
            @for (i of s.itens; track i) { <li>{{ i }}</li> }
          </ul>
        }
      }
      <h2>Contato</h2>
      <p>Dúvidas e pedidos: <a [href]="'mailto:' + email">{{ email }}</a>.</p>
      <p class="outros"><a routerLink="/termos">Termos de Uso</a> <a routerLink="/privacidade">Política de Privacidade</a> <a routerLink="/cookies">Cookies</a></p>
    </article>
  `,
  styles: `
    :host { display: block; background: #fff; color: #1e293b; }
    article { max-width: 760px; padding-top: 2.5rem; padding-bottom: 5rem; line-height: 1.65; }
    h1 { font-size: clamp(1.9rem, 5vw, 2.6rem); font-weight: 700; letter-spacing: -0.03em; color: #0f172a; }
    h2 { font-size: 1.25rem; font-weight: 700; margin: 2.25rem 0 0.6rem; color: #0f172a; }
    .data { color: #64748b; }
    li { margin-bottom: 0.4rem; }
    .outros { display: flex; flex-wrap: wrap; gap: 0.5rem 1.5rem; margin-top: 2.5rem; }
  `
})
export class Legal implements OnInit {
  private scroller = inject(ViewportScroller);
  readonly documento = DOCUMENTOS[inject(ActivatedRoute).snapshot.data['documento'] as keyof typeof DOCUMENTOS];
  readonly atualizadoEm = ATUALIZADO_EM;
  readonly email = EMAIL;

  ngOnInit(): void {
    this.scroller.scrollToPosition([0, 0]);
  }
}
