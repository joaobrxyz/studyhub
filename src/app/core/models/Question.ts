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