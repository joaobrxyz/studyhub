import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Auth } from '../../../core/services/auth';
import { environment } from '../../../../environments/environment.prod';

export type Avaliacao = 'NAO_LEMBREI' | 'DIFICIL' | 'LEMBREI';

export interface Flashcard {
  id: string;
  trilha: string;
  tituloDisciplina: string;
  tituloTema: string;
  frente: string;
  verso: string;
  fonte: string | null;
}

export interface MateriaFlashcards {
  trilha: string;
  disciplina: string;
  titulo: string;
  total: number;
  paraHoje: number;
  novos: number;
}

export interface ResumoFlashcards {
  paraHoje: number;
  restantesHoje: number | null; // Null sem limite (Premium)
  materias: MateriaFlashcards[];
}

export interface EstudoFlashcards {
  cartoes: Flashcard[];
  restantesHoje: number | null;
  proximaRevisao: string | null; // YYYY-MM-DD
}

/** Parte dos cartões a estudar. Vazio, é a revisão do dia em todas as trilhas. */
export interface FiltroEstudo {
  trilha?: string;
  disciplina?: string;
  tema?: string;
}

@Injectable({
  providedIn: 'root'
})
export class FlashcardService {
  private readonly API = `${environment.apiUrl}/flashcards`;
  private http = inject(HttpClient);
  private authService = inject(Auth);

  getResumo(): Observable<ResumoFlashcards> {
    return this.http.get<ResumoFlashcards>(`${this.API}/resumo`, { headers: this.getHeaders() });
  }

  getEstudo(filtro: FiltroEstudo): Observable<EstudoFlashcards> {
    return this.http.get<EstudoFlashcards>(`${this.API}/estudo`, { headers: this.getHeaders(), params: { ...filtro } });
  }

  responder(id: string, avaliacao: Avaliacao): Observable<{ proximaRevisao: string }> {
    return this.http.post<{ proximaRevisao: string }>(`${this.API}/${id}/resposta`, { avaliacao }, { headers: this.getHeaders() });
  }

  private getHeaders(): HttpHeaders {
    return new HttpHeaders({ Authorization: `Bearer ${this.authService.getToken()}` });
  }
}
