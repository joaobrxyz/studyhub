// Textos e datas da página do gabarito do 48º Exame. O site e o script que gera as páginas para o Google
// (scripts/paginas-das-questoes.mts) usam este arquivo. Por isso ele não pode importar nada do Angular.
// Fonte: edital de abertura do 48º Exame de Ordem Unificado, itens 3.1, 3.6.19, 4.1, 5.1 a 5.3, 5.9 e 5.15.

export const ROTA_DO_GABARITO_OAB = '/gabarito-oab-48';
/**
 * As respostas de cada cor, da questão 1 à 80, em uma linha só: "ABDC...", com X nas anuladas.
 * Vazio enquanto a FGV não publicou. É só preencher public/gabaritos/oab-48.json e publicar o site.
 */
export const ARQUIVO_DO_GABARITO_OAB = '/gabaritos/oab-48.json';
export const CORES_DO_CADERNO = ['branca', 'verde', 'amarela', 'azul'] as const;
export type CorDoCaderno = (typeof CORES_DO_CADERNO)[number];
export type GabaritoOab = Record<CorDoCaderno, string>;

export const QUESTOES_DA_OAB = 80;
export const ACERTOS_PARA_PASSAR = 40;

export const TITULO_DO_GABARITO_OAB = 'Gabarito da OAB 48: confira sua nota na 1ª fase';
export const DESCRICAO_DO_GABARITO_OAB =
  'Gabarito do 48º Exame da OAB, da prova de 10 de janeiro de 2027. Marque suas respostas e veja na hora quantas acertou, em qualquer cor de caderno.';

export const DATAS_DO_EXAME = [
  { data: '4 de janeiro', texto: 'Locais de prova' },
  { data: '10 de janeiro, das 13h às 18h', texto: 'Prova da 1ª fase' },
  { data: '10 de janeiro, até as 22h', texto: 'Gabarito preliminar' },
  { data: '12 a 14 de janeiro', texto: 'Recursos contra o gabarito' },
  { data: '27 de janeiro', texto: 'Resultado preliminar' },
  { data: '10 de fevereiro', texto: 'Resultado definitivo, depois dos recursos' },
  { data: '28 de fevereiro', texto: 'Prova da 2ª fase' }
];

export const PERGUNTAS = [
  {
    pergunta: 'Que horas sai o gabarito da OAB 48?',
    resposta: 'A FGV publica o gabarito preliminar até as 22h de domingo, 10 de janeiro de 2027, no horário de Brasília.'
  },
  {
    pergunta: 'Quantas questões preciso acertar?',
    resposta: 'Pelo menos 40 das 80. Quem faz 40 pontos ou mais vai para a 2ª fase, em 28 de fevereiro.'
  },
  {
    pergunta: 'E se uma questão for anulada?',
    resposta: 'Todos ganham o ponto dela, mesmo quem errou. Por isso, quem ficou perto de 40 ainda pode passar depois dos recursos.'
  },
  {
    pergunta: 'Como entro com recurso?',
    resposta: 'No site da FGV, da 0h de 12 de janeiro às 23h59 de 14 de janeiro.'
  }
];

export function gabaritoPublicado(gabarito: GabaritoOab): boolean {
  return CORES_DO_CADERNO.some((cor) => gabarito[cor]);
}

/** Uma letra a mais ou a menos mudaria a nota de todo mundo. O script confere antes de publicar. */
export function erroNoGabarito(gabarito: GabaritoOab): string | null {
  for (const cor of CORES_DO_CADERNO) {
    const letras = gabarito[cor];
    if (letras && !new RegExp(`^[ABCDX]{${QUESTOES_DA_OAB}}$`).test(letras)) {
      return `O gabarito da prova ${cor} precisa ter ${QUESTOES_DA_OAB} letras, só com A, B, C, D ou X, e tem ${letras.length}.`;
    }
  }
  return null;
}
