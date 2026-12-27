import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Auth } from '../../../core/services/auth';
import { Cor } from '../../../core/seo/questao-seo';
import { Questao } from '../../../core/models/Question';
import { Flashcard } from '../../flashcards/services/flashcard-service';
import { Dificuldade } from '../../simulados/services/simulado';
import { environment } from '../../../../environments/environment.prod';

export interface DisciplinaResumo {
  slug: string;
  titulo: string;
  grupo: string;
  questoesNaProva: number;
  totalQuestoes: number;
  respondidas: number;
  acertos: number;
  totalTemas: number;
  temasConcluidos: number;
}

export interface ProgressoTrilha {
  slug: string;
  totalQuestoes: number;
  respondidas: number;
  totalTemas: number;
  temasConcluidos: number;
}

export interface TemaDoDia {
  disciplina: string;
  tituloDisciplina: string;
  tema: string;
  titulo: string;
  totalQuestoes: number;
  respondidas: number;
  feito: boolean;
}

export interface PlanoDoDia {
  trilha: string;
  dataProva: string; // YYYY-MM-DD
  diasParaProva: number;
  metaTemas: number;
  temasFeitos: number;
  revisoes: number;
  cartoes: number; // Flashcards para rever hoje
  temas: TemaDoDia[]; // Pode ser menor que a meta quando a prova está muito perto
}

export interface ProximoTema {
  disciplina: string;
  tituloDisciplina: string;
  tema: string;
  titulo: string;
}

export interface Trilha {
  slug: string;
  titulo: string;
  dataProva: string | null; // YYYY-MM-DD
  totalQuestoes: number;
  respondidas: number;
  acertos: number;
  revisoesPendentes: number;
  totalTemas: number;
  temasConcluidos: number;
  temasPorDia: number | null;
  proximos: ProximoTema[];
  disciplinas: DisciplinaResumo[];
}

export interface TemaResumo {
  slug: string;
  titulo: string;
  baseLegal: string;
  totalQuestoes: number;
  respondidas: number;
  acertos: number;
  temAula: boolean;
  dataSugerida: string | null; // YYYY-MM-DD
}

export interface Disciplina {
  slug: string;
  titulo: string;
  questoesNaProva: number;
  lei: string | null;
  leiUrl: string | null;
  proximoTema: string | null;
  temas: TemaResumo[];
}

export interface TemaDetalhe {
  slug: string;
  titulo: string;
  tituloDisciplina: string;
  baseLegal: string;
  lei: string | null;
  leiUrl: string | null;
  aula: { videoId: string; titulo: string; canal: string | null } | null;
  questoes: Questao[];
  resultados: Record<string, boolean>;
  proximoTema: string | null;
  cartoes: number;
}

export interface ItemProva {
  questaoId: string;
  disciplina: string;
  tituloDisciplina: string;
  tema: string;
  tituloTema: string;
}

export interface Prova {
  id: string;
  nome: string;
  dificuldade: Dificuldade;
  duracaoMinutos: number;
  acertosParaPassar: number | null; // Null quando a prova não tem mínimo
  cor?: Cor | null; // Só nas provas reais: a cor em que as questões estão numeradas
  questoes: Questao[];
  itens: ItemProva[]; // Mesma ordem de "questoes"
}

export interface Demonstracao {
  questoes: Questao[];
  cartoes: Flashcard[];
}

@Injectable({
  providedIn: 'root'
})
export class TrilhaService {
  private readonly API = `${environment.apiUrl}/trilhas`;
  private http = inject(HttpClient);
  private authService = inject(Auth);

  listarProgresso(): Observable<ProgressoTrilha[]> {
    return this.http.get<ProgressoTrilha[]>(this.API, { headers: this.getHeaders() });
  }

  /** Amostra pública, para quem ainda não tem conta. */
  getDemonstracao(slug: string): Observable<Demonstracao> {
    return this.http.get<Demonstracao>(`${this.API}/${slug}/demonstracao`);
  }

  getPlanoDoDia(): Observable<PlanoDoDia[]> {
    return this.http.get<PlanoDoDia[]>(`${this.API}/plano-do-dia`, { headers: this.getHeaders() });
  }

  getTrilha(slug: string): Observable<Trilha> {
    return this.http.get<Trilha>(`${this.API}/${slug}`, { headers: this.getHeaders() });
  }

  getDisciplina(slug: string, disciplina: string): Observable<Disciplina> {
    return this.http.get<Disciplina>(`${this.API}/${slug}/disciplinas/${disciplina}`, { headers: this.getHeaders() });
  }

  getTema(slug: string, disciplina: string, tema: string): Observable<TemaDetalhe> {
    return this.http.get<TemaDetalhe>(`${this.API}/${slug}/disciplinas/${disciplina}/temas/${tema}`, {
      headers: this.getHeaders()
    });
  }

  getRevisao(slug: string): Observable<Questao[]> {
    return this.http.get<Questao[]>(`${this.API}/${slug}/revisao`, { headers: this.getHeaders() });
  }

  gerarProva(slug: string, prova: string): Observable<{ id: string }> {
    return this.http.post<{ id: string }>(`${this.API}/${slug}/simulado`, {}, { headers: this.getHeaders(), params: { prova } });
  }

  /** Prova real, na ordem da cor escolhida. Na OAB, "ano" é o número do exame. */
  gerarProvaReal(slug: string, params: { ano: number; cor: string; dia: number; idioma?: string }): Observable<{ id: string }> {
    return this.http.post<{ id: string }>(`${this.API}/${slug}/prova-real`, {}, { headers: this.getHeaders(), params });
  }

  getProva(slug: string, id: string): Observable<Prova> {
    return this.http.get<Prova>(`${this.API}/${slug}/simulado/${id}`, { headers: this.getHeaders() });
  }

  salvarDataProva(slug: string, dataProva: string | null): Observable<void> {
    return this.http.put<void>(`${this.API}/${slug}/plano`, { dataProva }, { headers: this.getHeaders() });
  }

  /** Data local em YYYY-MM-DD (toISOString usaria UTC e viraria o dia às 21h). */
  static dataLocal(diasAFrente = 0): string {
    const d = new Date();
    d.setDate(d.getDate() + diasAFrente);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  private getHeaders(): HttpHeaders {
    return new HttpHeaders({ Authorization: `Bearer ${this.authService.getToken()}` });
  }
}
