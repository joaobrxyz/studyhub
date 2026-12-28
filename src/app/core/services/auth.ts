import { Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Observable, Subject, of, throwError } from 'rxjs';
import { catchError, finalize, map, shareReplay, switchMap } from 'rxjs/operators';
import { environment } from '../../../environments/environment.prod';

type AntesDeEntrar = (token: string) => Observable<unknown>;

export interface Credenciais {
  email: string;
  password: string;
  manterConectado?: boolean;
}

export interface LoginGoogle {
  credencial: string;
  manterConectado: boolean;
  senha?: string;
  apagarSenha?: boolean;
}

interface Entrada {
  token: string;
  /** O login com Google acabou de criar a conta. */
  contaNova?: boolean;
}

interface ResetPasswordPayload {
  token: string;
  newPassword: string;
}

@Injectable({
  providedIn: 'root',
})
export class Auth {
  private apiUrl = `${environment.apiUrl}/auth`;
  private readonly tokenKey = 'studyhub_token';
  public loginStatusChanged = new Subject<void>();

  /** Renovação em andamento, para pedidos ao mesmo tempo não renovarem duas vezes. */
  private renovacao: Observable<string> | null = null;
  private ultimoUso = Date.now();

  constructor(private http: HttpClient) {}

  /** "antesDeEntrar" roda com o token novo, antes de a tela trocar para a de quem está logado. */
  login(credenciais: Credenciais, antesDeEntrar?: AntesDeEntrar): Observable<Entrada> {
    const { email, password, manterConectado = false } = credenciais;
    return this.entrar('/signin', { email, senha: password, manterConectado }, antesDeEntrar).pipe(
      catchError((err: HttpErrorResponse) => throwError(() => ({
        error: { message: err.status === 401 ? 'E-mail ou senha inválidos. Se você criou a conta com o Google, use o botão abaixo.' : 'Não foi possível entrar. Tente de novo.' }
      })))
    );
  }

  /** Dá erro 409 se o e-mail já tem conta com senha: ela só é ligada com a senha, ou apagando a senha. */
  loginGoogle(pedido: LoginGoogle, antesDeEntrar?: AntesDeEntrar): Observable<Entrada> {
    return this.entrar('/google', pedido, antesDeEntrar);
  }

  // A resposta traz o token curto e deixa a sessão em um cookie que os scripts da página não leem
  private entrar(rota: string, corpo: unknown, antesDeEntrar: AntesDeEntrar = () => of(null)): Observable<Entrada> {
    return this.http.post<Entrada>(this.apiUrl + rota, corpo, { withCredentials: true }).pipe(
      switchMap((entrada) => antesDeEntrar(entrada.token).pipe(map(() => {
        localStorage.setItem(this.tokenKey, entrada.token);
        this.loginStatusChanged.next();
        return entrada;
      })))
    );
  }

  register(payload: any): Observable<any> {
    return this.http.post(this.apiUrl + '/signup', payload);
  }

  getToken(): string | null {
    return localStorage.getItem(this.tokenKey);
  }

  /** E-mail da conta que está no token. Não muda quando o acesso é renovado. */
  get conta(): string | null {
    return this.dadosDoToken()?.sub ?? null;
  }

  isLoggedIn(): boolean {
    return !!this.getToken();
  }

  /** O token acabou ou acaba nos próximos segundos. */
  precisaRenovar(folga = 30_000): boolean {
    return this.isLoggedIn() && (this.dadosDoToken()?.exp ?? 0) * 1000 - Date.now() < folga;
  }

  /** Pede outro token com o cookie da sessão. Se a sessão acabou (401), a conta sai deste aparelho. */
  renovar(): Observable<string> {
    this.renovacao ??= this.http.post<{ token: string }>(`${this.apiUrl}/refresh`, null, { withCredentials: true }).pipe(
      map(({ token }) => {
        // Se a pessoa saiu enquanto a resposta vinha, não entra de novo
        if (this.isLoggedIn()) localStorage.setItem(this.tokenKey, token);
        return token;
      }),
      catchError((err: HttpErrorResponse) => {
        if (err.status === 401) this.esquecer();
        return throwError(() => err);
      }),
      finalize(() => (this.renovacao = null)),
      shareReplay(1)
    );
    return this.renovacao;
  }

  /**
   * Durante uma prova, a pessoa pode passar horas sem o site falar com a API. Enquanto ela estiver usando
   * a página, renova o acesso antes de acabar; com a página parada, deixa o prazo da sessão correr.
   */
  manterEnquantoUsa(): void {
    for (const evento of ['pointerdown', 'keydown', 'scroll']) {
      addEventListener(evento, () => (this.ultimoUso = Date.now()), { passive: true });
    }
    setInterval(() => {
      const emUso = Date.now() - this.ultimoUso < 15 * 60_000;
      if (emUso && this.precisaRenovar(2 * 60_000)) this.renovar().subscribe({ error: () => {} });
    }, 60_000);
  }

  logout(): void {
    this.http.post(`${this.apiUrl}/signout`, null, { withCredentials: true }).subscribe({ error: () => {} });
    this.esquecer();
  }

  private esquecer(): void {
    localStorage.removeItem(this.tokenKey);
    localStorage.removeItem('usuario');
    this.loginStatusChanged.next();
  }

  private dadosDoToken(): { sub?: string; exp?: number } | null {
    try {
      return JSON.parse(atob(this.getToken()!.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
    } catch {
      return null;
    }
  }

  requestPasswordReset(email: string): Observable<any> {
    return this.http.post(`${this.apiUrl}/forgot-password`, { email }, { responseType: 'text' as 'json' });
  }

  resetPassword(payload: ResetPasswordPayload): Observable<any> {
    return this.http.post(`${this.apiUrl}/reset-password`, payload, { responseType: 'text' as 'json' });
  }
}
