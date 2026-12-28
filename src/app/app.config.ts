import { ApplicationConfig, provideBrowserGlobalErrorListeners, provideZoneChangeDetection } from '@angular/core';
import { TitleStrategy, provideRouter } from '@angular/router';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { DomSanitizer } from '@angular/platform-browser';
import { SANITIZE, provideMarkdown } from 'ngx-markdown';
import { sanitizarComFormulas } from './shared/pipes/formulas';
import { routes } from './app.routes';
import { TituloDaPagina } from './core/services/titulo-da-pagina';
import { authInterceptor } from './core/interceptors/auth.interceptor';
import { provideCharts, withDefaultRegisterables } from 'ng2-charts';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideZoneChangeDetection({ eventCoalescing: true }),
    provideRouter(routes),
    { provide: TitleStrategy, useClass: TituloDaPagina },
    provideHttpClient(
      withInterceptors([authInterceptor])
    ),
    provideMarkdown({
      sanitize: { provide: SANITIZE, useFactory: sanitizarComFormulas, deps: [DomSanitizer] },
    }),
    provideCharts(withDefaultRegisterables())
  ]
};
