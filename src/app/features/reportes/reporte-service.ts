import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment.prod';
import { Auth } from '../../core/services/auth';

export const MOTIVOS = {
  GABARITO: 'Gabarito errado',
  TEXTO: 'Texto com erro ou faltando',
  IMAGEM: 'Imagem não abre',
  RESOLUCAO: 'Erro na resolução',
  OUTRO: 'Outro problema'
};
export type Motivo = keyof typeof MOTIVOS;

export interface Reporte {
  id: string;
  questaoId: string;
  slug: string | null;
  motivo: Motivo;
  detalhe: string | null;
  criadoEm: string;
}

/** Avisos de erro nas questões. Qualquer pessoa envia; só o administrador lê e resolve. */
@Injectable({ providedIn: 'root' })
export class ReporteService {
  private http = inject(HttpClient);
  private auth = inject(Auth);
  private readonly API = `${environment.apiUrl}/reportes`;

  enviar(questaoId: string, motivo: Motivo, detalhe: string): Observable<void> {
    return this.http.post<void>(this.API, { questaoId, motivo, detalhe });
  }

  getAbertos(): Observable<Reporte[]> {
    return this.http.get<Reporte[]>(this.API, { headers: this.token });
  }

  resolver(id: string): Observable<void> {
    return this.http.delete<void>(`${this.API}/${id}`, { headers: this.token });
  }

  private get token(): Record<string, string> {
    return { Authorization: `Bearer ${this.auth.getToken()}` };
  }
}
