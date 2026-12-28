import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { Observable, catchError, forkJoin, map, of, tap } from 'rxjs';
import { environment } from '../../../environments/environment.prod';
import { RegistrarTentativaDTO } from '../../features/questions/services/historico-service';
import type { NovoPlano, NovoSemestre } from '../../features/trilhas/services/trilha-service';

const CHAVE = 'studyhub_visitante';
const CHAVE_PLANO = 'studyhub_visitante_plano';

/** Guarda na aba as respostas e o plano de quem ainda não entrou, para salvar na conta depois. */
@Injectable({
  providedIn: 'root'
})
export class Visitante {
  private http = inject(HttpClient);

  guardar(resposta: RegistrarTentativaDTO): void {
    this.gravar([...this.ler<RegistrarTentativaDTO[]>(CHAVE, []).filter((r) => r.questaoId !== resposta.questaoId), resposta]);
  }

  guardarPlano(plano: NovoPlano | NovoSemestre): void {
    this.gravar(plano, CHAVE_PLANO);
  }

  get plano(): NovoPlano | NovoSemestre | null {
    return this.ler<NovoPlano | NovoSemestre | null>(CHAVE_PLANO, null);
  }

  /** Salva as respostas e o plano na conta do token. Uma falha aqui não pode impedir o login. */
  enviar(token: string): Observable<void> {
    return forkJoin([this.enviarRespostas(token), this.enviarPlano(token)]).pipe(map(() => undefined));
  }

  private enviarPlano(token: string): Observable<void> {
    const plano = this.plano;
    if (!plano) return of(undefined);
    const { trilha, ...escolhas } = plano;
    return this.http.put<void>(`${environment.apiUrl}/trilhas/${trilha}/${'materias' in plano ? 'semestre' : 'plano'}`, escolhas, {
      headers: { Authorization: `Bearer ${token}` }
    }).pipe(
      tap(() => this.gravar(null, CHAVE_PLANO)),
      catchError(() => of(undefined))
    );
  }

  private enviarRespostas(token: string): Observable<void> {
    const respostas = this.ler<RegistrarTentativaDTO[]>(CHAVE, []);
    if (respostas.length === 0) return of(undefined);
    return this.http.post<void>(`${environment.apiUrl}/historico-questoes/registrar-lote`, respostas, {
      headers: { Authorization: `Bearer ${token}` }
    }).pipe(
      tap(() => this.gravar([])),
      catchError(() => of(undefined))
    );
  }

  private ler<T>(chave: string, vazio: T): T {
    try {
      return JSON.parse(sessionStorage.getItem(chave) ?? 'null') ?? vazio;
    } catch {
      return vazio;
    }
  }

  private gravar(valor: unknown, chave = CHAVE): void {
    try {
      sessionStorage.setItem(chave, JSON.stringify(valor));
    } catch {
      // Sem armazenamento no navegador, o que o visitante fez só não é salvo
    }
  }
}

/** Página para onde ir depois de entrar: a que a pessoa tentou abrir, ou o Dashboard. */
export function destinoAposEntrar(route: ActivatedRoute): string {
  const voltar = route.snapshot.queryParamMap.get('voltar') ?? '';
  return /^\/(?![/\\]|auth)/.test(voltar) ? voltar : '/dashboard';
}
