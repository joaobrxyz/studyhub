import type { Numeros } from '../seo/questao-seo';

export interface Questao {
  id: string;
  enunciado: string;
  resposta: string;
  alternativas: string[];
  disciplina: string;
  dificuldade: string;
  ano: string; 
  edicao: string;
  instituicao: string;
  topicos: string[];
  resolucaoTexto?: string;
  resolucaoVideoId?: string;
  /** Anulada pela banca: não vale acerto nem erro. */
  anulada?: boolean;
  /** Endereço depois de /questoes/, como "enem/2026/questao-30-prova-azul". */
  slug?: string;
  /** Número da questão em cada cor de prova. */
  numeros?: Numeros;
  /** Parte da resolução que fica aberta para todos. */
  analise?: string;
}

export function seloAnulada(questao: Questao): string {
  return questao.instituicao === 'ENEM' ? 'Anulada pelo Inep' : 'Anulada pela banca';
}

export interface PageableResponse<T> {
  content: T[];
  totalPages: number;
  totalElements: number;
  size: number;
  number: number; 
}