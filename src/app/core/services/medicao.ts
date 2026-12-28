import { DOCUMENT } from '@angular/common';
import { Injectable, inject } from '@angular/core';
import { NavigationEnd, NavigationStart, Router } from '@angular/router';

type Parametros = Record<string, string | number | undefined>;
declare const gtag: ((...args: unknown[]) => void) | undefined;

/** Tempo para a página de questão e a de gabarito escreverem o próprio título. */
const ESPERA_DO_TITULO = 1000;

/**
 * Envia ao Google Analytics as páginas abertas e os passos importantes.
 * Nunca envie nome, e-mail, token ou qualquer dado que identifique a pessoa.
 */
@Injectable({ providedIn: 'root' })
export class Medicao {
  private router = inject(Router);
  private document = inject(DOCUMENT);
  private caminho?: string;
  private pendente?: { timer: ReturnType<typeof setTimeout>; enviar: () => void };

  iniciar(): void {
    this.router.events.subscribe((e) => {
      if (e instanceof NavigationStart) {
        this.enviarPendente();
        // No clique, e não na página: quem não tem conta é levado ao login antes de ver o Premium
        if (semBusca(e.url) === '/premium' && this.caminho && this.caminho !== '/premium') {
          this.evento('premium_clique', { origem: this.caminho });
        }
      }
      if (e instanceof NavigationEnd) this.pagina(semBusca(e.urlAfterRedirects));
    });
    this.document.defaultView?.addEventListener('pagehide', () => this.enviarPendente());
  }

  evento(nome: string, parametros: Parametros = {}): void {
    // Um bloqueador de anúncios pode impedir o Analytics; o site segue igual
    if (typeof gtag === 'function') gtag('event', nome, parametros);
  }

  private pagina(caminho: string): void {
    if (caminho === this.caminho) return; // Só mudou um filtro ou a página da lista
    const primeira = this.caminho === undefined;
    const anterior = this.document.location.origin + (this.caminho ?? '');
    this.caminho = caminho;

    // Na primeira página, o index.html já definiu o endereço, com a campanha (utm) se houver
    if (!primeira && typeof gtag === 'function') {
      gtag('set', { page_location: this.document.location.origin + caminho, page_referrer: anterior });
    }
    const enviar = () => {
      this.pendente = undefined;
      this.evento('page_view', { page_title: this.document.title });
    };
    this.pendente = { enviar, timer: setTimeout(enviar, ESPERA_DO_TITULO) };
  }

  private enviarPendente(): void {
    if (!this.pendente) return;
    clearTimeout(this.pendente.timer);
    this.pendente.enviar();
  }
}

function semBusca(url: string): string {
  return url.split(/[?#]/)[0];
}
