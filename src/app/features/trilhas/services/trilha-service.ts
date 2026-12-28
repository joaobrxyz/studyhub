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

/** Como a pessoa vai em uma matéria. */
export type Nivel = 'FRACO' | 'MEDIO' | 'BOM' | 'PULAR';

export interface Materia {
  slug: string;
  titulo: string;
  grupo: string;
  totalTemas: number;
}

/**
 * Escolhas de quem monta um plano. "dias" vai de 1 (segunda) a 7 (domingo). "minutos" tem o tempo de segunda a
 * domingo, com 0 nos dias livres, e só vai quando a pessoa informa. "niveis" usa o slug da matéria.
 */
export interface NovoPlano {
  trilha: string;
  dataProva: string; // YYYY-MM-DD
  dias: number[];
  minutos?: number[] | null;
  niveis?: Record<string, Nivel>;
}

/** RETA_FINAL são os últimos dias, só de revisão, e VESPERA é o dia antes da prova. */
export type TipoDeDia = 'ESTUDO' | 'REVISAO' | 'LIVRE' | 'FOLGA' | 'SIMULADO' | 'RETA_FINAL' | 'VESPERA';

/** Simulado dentro do plano. O da reta final é uma prova antiga completa. */
export interface SimuladoDoPlano {
  alvo: string; // Identifica o simulado para mudar o dia
  dia: string;
  parte: number; // 1º ou 2º dia da prova, no ENEM; 0 nas outras
  retaFinal: boolean;
  feito: boolean;
  movido: boolean;
}

/** Matérias que a pessoa cursa. "provas" só tem as que já têm data. "dias" é null quando são todos. */
export interface Semestre {
  materias: string[];
  provas: Record<string, string>; // YYYY-MM-DD
  dias: number[] | null;
}

export interface NovoSemestre extends Semestre {
  trilha: string;
}

export interface ProvaDaMateria {
  data: string;
  materia: string;
}

export interface DiaDaPrevia {
  data: string; // YYYY-MM-DD
  livre: boolean;
  totalTemas: number;
  temas: { tituloDisciplina: string; titulo: string; totalQuestoes: number }[]; // Só os primeiros do dia
  tipo?: TipoDeDia;
}

export interface PreviaPlano {
  trilha: string;
  dataProva: string;
  diasParaProva: number;
  totalTemas: number;
  temasPorDia: number | null; // Null quando muda conforme o dia
  temasNaSemana: number;
  faltaTempo: boolean;
  terminaEm: string | null;
  semana: DiaDaPrevia[];
}

export interface TemaDaAgenda extends TemaDoDia {
  /** A pessoa escolheu o dia deste tema. */
  movido: boolean;
}

export interface DiaDaAgenda {
  data: string; // YYYY-MM-DD
  tipo: TipoDeDia;
  temas: TemaDaAgenda[];
  simulado?: SimuladoDoPlano | null;
}

/** O plano dia a dia, das últimas semanas até a véspera da prova. Vazio sem data de prova. */
export interface Agenda {
  hoje: string;
  dataProva: string | null;
  dias: DiaDaAgenda[];
  provas?: ProvaDaMateria[] | null; // Só no curso superior
}

/** Tema concluído com poucos acertos, para refazer hoje. */
export interface Reforco {
  disciplina: string;
  tituloDisciplina: string;
  tema: string;
  titulo: string;
  acertos: number;
  totalQuestoes: number;
}

export interface PlanoDoDia {
  trilha: string;
  dataProva: string; // YYYY-MM-DD
  diasParaProva: number;
  metaTemas: number;
  temasFeitos: number;
  revisoes: number;
  cartoes: number; // Flashcards para rever hoje
  proximoDia?: string | null; // Só em dia livre: quando voltam os temas
  faltas?: number; // Dias de estudo em branco desde a última resposta
  reforcos?: Reforco[];
  tipo?: TipoDeDia;
  simulado?: SimuladoDoPlano | null; // O de hoje ou um que ficou para trás
  temasDeFora?: number; // Na reta final, os que não deu tempo de estudar
  ajuste?: { antes: string[]; depois: string[] } | null; // Matérias que o último simulado mudou de lugar
  semestre?: boolean; // Curso superior, com uma prova por matéria
  proximaProva?: ProvaDaMateria | null;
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
  dias?: number[] | null; // Dias de estudo; null quando são todos
  minutos?: number[] | null;
  niveis?: Record<string, Nivel>;
  totalQuestoes: number;
  respondidas: number;
  acertos: number;
  revisoesPendentes: number;
  totalTemas: number;
  temasConcluidos: number;
  temasPorDia: number | null; // Null sem data de prova ou quando muda conforme o dia
  temasNaSemana?: number;
  faltaTempo?: boolean;
  proximos: ProximoTema[];
  disciplinas: DisciplinaResumo[];
  semestre?: Semestre | null; // Só no curso superior, depois de escolher as matérias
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
  pulado?: boolean; // A pessoa já sabe e tirou do plano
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

  /** Simulado de um curso superior, só com as matérias escolhidas. */
  gerarSimuladoDoCurso(slug: string, materias: string[], questoes: number): Observable<{ id: string }> {
    return this.http.post<{ id: string }>(`${this.API}/${slug}/simulado-do-curso`, {}, {
      headers: this.getHeaders(), params: { materias: materias.join(','), questoes }
    });
  }

  /** Prova real, na ordem da cor escolhida. Na OAB, "ano" é o número do exame. */
  gerarProvaReal(slug: string, params: { ano: number; cor: string; dia: number; idioma?: string }): Observable<{ id: string }> {
    return this.http.post<{ id: string }>(`${this.API}/${slug}/prova-real`, {}, { headers: this.getHeaders(), params });
  }

  getProva(slug: string, id: string): Observable<Prova> {
    return this.http.get<Prova>(`${this.API}/${slug}/simulado/${id}`, { headers: this.getHeaders() });
  }

  /** Pública: como ficaria o plano de quem ainda não começou. */
  getPreviaDoPlano({ trilha, ...escolhas }: NovoPlano): Observable<PreviaPlano> {
    return this.http.post<PreviaPlano>(`${this.API}/${trilha}/previa-do-plano`, escolhas);
  }

  /** Pública: matérias da trilha, para a pessoa dizer como vai em cada uma. */
  getMaterias(slug: string): Observable<Materia[]> {
    return this.http.get<Materia[]>(`${this.API}/${slug}/materias`);
  }

  salvarPlano({ trilha, ...escolhas }: NovoPlano): Observable<void> {
    return this.http.put<void>(`${this.API}/${trilha}/plano`, escolhas, { headers: this.getHeaders() });
  }

  salvarSemestre({ trilha, ...escolhas }: NovoSemestre): Observable<void> {
    return this.http.put<void>(`${this.API}/${trilha}/semestre`, escolhas, { headers: this.getHeaders() });
  }

  getAgenda(slug: string): Observable<Agenda> {
    return this.http.get<Agenda>(`${this.API}/${slug}/agenda`, { headers: this.getHeaders() });
  }

  /** Põe um tema em um dia. Com null, o plano volta a escolher. */
  moverTema(slug: string, { disciplina, tema }: TemaDoDia, data: string | null): Observable<void> {
    return this.http.put<void>(`${this.API}/${slug}/disciplinas/${disciplina}/temas/${tema}/dia`, { data }, {
      headers: this.getHeaders()
    });
  }

  moverSimulado(slug: string, { alvo }: SimuladoDoPlano, data: string | null): Observable<void> {
    return this.http.put<void>(`${this.API}/${slug}/agenda/simulados/${alvo}/dia`, { data }, { headers: this.getHeaders() });
  }

  marcarFolga(slug: string, de: string, ate: string, folga: boolean): Observable<void> {
    return this.http.put<void>(`${this.API}/${slug}/agenda/folgas`, { de, ate, folga }, { headers: this.getHeaders() });
  }

  /** Tira do plano um tema que a pessoa já sabe, ou põe de volta. */
  pularTema(slug: string, disciplina: string, tema: string, pulado: boolean): Observable<void> {
    return this.http.put<void>(`${this.API}/${slug}/disciplinas/${disciplina}/temas/${tema}/pulado`, { pulado }, {
      headers: this.getHeaders()
    });
  }

  apagarPlano(slug: string): Observable<void> {
    return this.http.put<void>(`${this.API}/${slug}/plano`, { dataProva: null }, { headers: this.getHeaders() });
  }

  /** Data local em YYYY-MM-DD (toISOString usaria UTC e viraria o dia às 21h). */
  static dataLocal(diasAFrente = 0): string {
    const d = new Date();
    d.setDate(d.getDate() + diasAFrente);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  /** Escreve uma data YYYY-MM-DD em português. O meio-dia impede o fuso de mudar o dia. */
  static escreverData(data: string, formato: Intl.DateTimeFormatOptions): string {
    return new Date(`${data}T12:00`).toLocaleDateString('pt-BR', formato);
  }

  private getHeaders(): HttpHeaders {
    return new HttpHeaders({ Authorization: `Bearer ${this.authService.getToken()}` });
  }
}
