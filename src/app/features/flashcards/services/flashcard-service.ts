import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Auth } from '../../../core/services/auth';
import { environment } from '../../../../environments/environment.prod';

export type Avaliacao = 'NAO_LEMBREI' | 'DIFICIL' | 'LEMBREI';

export interface Flashcard {
  id: string;
  trilha: string;
  disciplina: string;
  tituloDisciplina: string;
  tema: string;
  tituloTema: string;
  frente: string;
  verso: string;
  fonte: string | null;
  proprio: boolean;
  proximaRevisao: string | null; // YYYY-MM-DD; null se ainda não foi estudado
}

export interface SalvarFlashcard {
  trilha: string;
  disciplina: string;
  tema: string;
  frente: string;
  verso: string;
  fonte?: string | null;
  questaoId?: string;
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
  proprios: number;
  limiteProprios: number | null;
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

  listarProprios(): Observable<Flashcard[]> {
    return this.http.get<Flashcard[]>(`${this.API}/meus`, { headers: this.getHeaders() });
  }

  salvar(cartao: SalvarFlashcard, id?: string): Observable<Flashcard> {
    const opcoes = { headers: this.getHeaders() };
    return id ? this.http.put<Flashcard>(`${this.API}/${id}`, cartao, opcoes) : this.http.post<Flashcard>(this.API, cartao, opcoes);
  }

  excluir(id: string): Observable<void> {
    return this.http.delete<void>(`${this.API}/${id}`, { headers: this.getHeaders() });
  }

  // --- Só administradores ---

  listarPendentes(): Observable<Flashcard[]> {
    return this.http.get<Flashcard[]>(`${this.API}/pendentes`, { headers: this.getHeaders() });
  }

  importar(cartoes: SalvarFlashcard[]): Observable<{ importados: number }> {
    return this.http.post<{ importados: number }>(`${this.API}/lote`, cartoes, { headers: this.getHeaders() });
  }

  publicar(ids: string[]): Observable<void> {
    return this.http.post<void>(`${this.API}/publicar`, ids, { headers: this.getHeaders() });
  }

  private getHeaders(): HttpHeaders {
    return new HttpHeaders({ Authorization: `Bearer ${this.authService.getToken()}` });
  }
}
