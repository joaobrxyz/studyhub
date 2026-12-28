import { Questao } from '../../core/models/Question';

const DIFICULDADES = ['FACIL', 'MEDIO', 'DIFICIL'];
const TEXTOS = { enunciado: 'enunciado', disciplina: 'disciplina' } as const;

export interface Conferencia {
  questoes: Questao[];
  /** Um texto por questão com problema, como "Questão 3: falta o enunciado." */
  erros: string[];
}

/** Lê o arquivo e procura o que a API recusaria ou o que deixaria a questão sem funcionar no site. */
export function conferirQuestoes(texto: string): Conferencia {
  let lido: unknown;
  try {
    lido = JSON.parse(texto);
  } catch {
    return { questoes: [], erros: ['O arquivo não é um JSON válido.'] };
  }
  if (!Array.isArray(lido) || !lido.length) return { questoes: [], erros: ['O arquivo precisa ter uma lista de questões.'] };

  const questoes = lido as Questao[];
  const ids = new Set<string>();
  const erros = questoes.flatMap((q, i) => {
    const problemas = problemasDa(q);
    if (q?.id) {
      if (ids.has(q.id)) problemas.push('o id se repete no arquivo');
      ids.add(q.id);
    }
    return problemas.length ? [`Questão ${i + 1}: ${problemas.join(', ')}.`] : [];
  });
  return { questoes, erros };
}

function problemasDa(q: Questao): string[] {
  if (!q || typeof q !== 'object') return ['não é uma questão'];
  const problemas: string[] = [];
  // Sem id, enviar o arquivo de novo criaria uma cópia
  if (typeof q.id !== 'string' || !/^[0-9a-f]{24}$/.test(q.id)) problemas.push('o id precisa ter 24 letras de a até f ou números');
  for (const [campo, nome] of Object.entries(TEXTOS) as [keyof typeof TEXTOS, string][]) {
    if (typeof q[campo] !== 'string' || !q[campo].trim()) problemas.push(`falta o campo ${nome}`);
  }
  if (!DIFICULDADES.includes(q.dificuldade)) problemas.push('a dificuldade precisa ser FACIL, MEDIO ou DIFICIL');
  if (!Array.isArray(q.alternativas) || q.alternativas.length < 2 || q.alternativas.some((a) => typeof a !== 'string')) {
    problemas.push('faltam alternativas');
  } else if (typeof q.resposta !== 'string' || !/^\d$/.test(q.resposta) || +q.resposta >= q.alternativas.length) {
    problemas.push('a resposta não aponta para uma alternativa');
  }
  return problemas;
}
