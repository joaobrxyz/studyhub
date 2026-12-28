import { HttpErrorResponse, HttpEvent, HttpInterceptorFn, HttpRequest } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, catchError, switchMap, throwError } from 'rxjs';
import Swal from 'sweetalert2';
import { Auth } from '../services/auth';

/** Nos pedidos feitos com a conta, troca o token vencido por um novo antes de enviar. */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(Auth);
  const router = inject(Router);

  // Os serviços colocam o cabeçalho. Sem ele, ou nas rotas de login, não há o que renovar
  if (!req.headers.has('Authorization') || !auth.isLoggedIn() || req.url.includes('/auth/')) return next(req);

  const renovarEEnviar = (): Observable<HttpEvent<unknown>> => auth.renovar().pipe(
    catchError((erro: HttpErrorResponse) => {
      if (erro.status === 401) avisarQueSaiu(router);
      return throwError(() => erro);
    }),
    switchMap((token) => next(comToken(req, token)))
  );

  if (auth.precisaRenovar()) return renovarEEnviar();
  return next(req).pipe(
    // O relógio do aparelho pode estar errado: se a API recusar o token, tenta com um novo
    catchError((erro: HttpErrorResponse) => (erro.status === 401 ? renovarEEnviar() : throwError(() => erro)))
  );
};

function comToken(req: HttpRequest<unknown>, token: string): HttpRequest<unknown> {
  return req.clone({ setHeaders: { Authorization: `Bearer ${token}` } });
}

function avisarQueSaiu(router: Router): void {
  if (Swal.isVisible()) return; // Vários pedidos ao mesmo tempo, um aviso só
  const voltar = router.url;
  Swal.fire({
    title: 'Entre de novo',
    text: 'Sua sessão acabou ou a conta foi aberta em mais de 3 aparelhos.',
    icon: 'info',
    confirmButtonText: 'Entrar',
    confirmButtonColor: '#0d6efd'
  }).then(() => router.navigate(['/auth/login'], { queryParams: { voltar } }));
}
