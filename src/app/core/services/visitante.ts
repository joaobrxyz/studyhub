import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { Observable, catchError, of, tap } from 'rxjs';
import { environment } from '../../../environments/environment.prod';
import { RegistrarTentativaDTO } from '../../features/questions/services/historico-service';

const CHAVE = 'studyhub_visitante';

/** Guarda na aba as respostas de quem ainda não entrou, para salvar na conta depois. */
@Injectable({
  providedIn: 'root'
})
export class Visitante {
  private http = inject(HttpClient);

  guardar(resposta: RegistrarTentativaDTO): void {
    this.gravar([...this.ler().filter((r) => r.questaoId !== resposta.questaoId), resposta]);
  }

  /** Salva as respostas na conta do token. Uma falha aqui não pode impedir o login. */
  enviar(token: string): Observable<void> {
    const respostas = this.ler();
    if (respostas.length === 0) return of(undefined);
    return this.http.post<void>(`${environment.apiUrl}/historico-questoes/registrar-lote`, respostas, {
      headers: { Authorization: `Bearer ${token}` }
    }).pipe(
      tap(() => this.gravar([])),
      catchError(() => of(undefined))
    );
  }

  private ler(): RegistrarTentativaDTO[] {
    try {
      return JSON.parse(sessionStorage.getItem(CHAVE) ?? '[]');
    } catch {
      return [];
    }
  }

  private gravar(respostas: RegistrarTentativaDTO[]): void {
    try {
      sessionStorage.setItem(CHAVE, JSON.stringify(respostas));
    } catch {
      // Sem armazenamento no navegador, as respostas do visitante só não são salvas
    }
  }
}

/** Página para onde ir depois de entrar: a que a pessoa tentou abrir, ou o Dashboard. */
export function destinoAposEntrar(route: ActivatedRoute): string {
  const voltar = route.snapshot.queryParamMap.get('voltar') ?? '';
  return /^\/(?![/\\]|auth)/.test(voltar) ? voltar : '/dashboard';
}
