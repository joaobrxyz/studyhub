import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable, finalize, of, shareReplay, tap } from 'rxjs';
import { Auth } from '../../../core/services/auth';
import { environment } from '../../../../environments/environment.prod';

// Define a estrutura do usuário esperada da API
export interface Usuario {
  nome: string;
  email: string;
  quantidadeSimulados: number;
  curso: string;
  streakAtual: number
  premium: boolean;
  dataFimPremium: string;
}

@Injectable({
  providedIn: 'root'
})
export class UserService {
  private apiUrl = `${environment.apiUrl}/user`;
  private http = inject(HttpClient);
  private authService = inject(Auth);

  private usuarioCache: Usuario | null = null;
  /** Busca em andamento, para o menu e a página não pedirem o mesmo usuário ao mesmo tempo. */
  private busca: Observable<Usuario> | null = null;

  constructor() {
    // Escuta o sinal de mudança de login do Auth
    this.authService.loginStatusChanged.subscribe(() => {
      this.busca = null;
      if (!this.authService.isLoggedIn()) {
        this.usuarioCache = null; 
      }
    });
  }

  private getHeaders(): HttpHeaders {
    const token = this.authService.getToken();
    return new HttpHeaders({
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    });
  }

  /**
   * Busca os dados do usuário logado na API.
   * @returns Um Observable com os dados do usuário.
   */
  getUsuarioLogado(): Observable<Usuario> {
    // Se já temos o usuário no cache, retorna ele IMEDIATAMENTE sem ir ao servidor
    if (this.usuarioCache) {
      return of(this.usuarioCache);
    }

    if (!this.busca) {
      const busca = this.atualizarDadosUsuario().pipe(
        finalize(() => {
          if (this.busca === busca) this.busca = null;
        }),
        shareReplay(1)
      );
      this.busca = busca;
    }
    return this.busca;
  }

  atualizarDadosUsuario(): Observable<Usuario> {
    const conta = this.authService.conta;
    if (!this.authService.isLoggedIn()) throw new Error('Token não encontrado.');

    return this.http.get<Usuario>(this.apiUrl, { headers: this.getHeaders() }).pipe(
      tap(user => {
        // Se a conta mudou durante a busca, a resposta é de outra pessoa
        if (this.authService.conta === conta) this.usuarioCache = user;
      })
    );
  }

  atualizarUsuario(dados: Usuario): Observable<void> {
    // Envia o objeto usuário modificado para o backend
    return this.http.put<void>(this.apiUrl, dados, { headers: this.getHeaders() });
  }

  limparCache() {
    this.usuarioCache = null;
  }
}