// Textos e endereços das páginas de questão. O site e o script que gera as páginas
// prontas (scripts/paginas-das-questoes.mts) usam este arquivo, para os dois dizerem o mesmo.
// Por isso ele não pode importar nada do Angular.
import type { Questao } from '../models/Question';

export const SITE = 'https://studyhub.com.br';

/** "unica" é a prova sem cor conhecida, como os exames da OAB que a FGV tirou do ar. */
export type Cor = 'azul' | 'amarela' | 'branca' | 'cinza' | 'rosa' | 'verde' | 'unica';
export const CORES: Cor[] = ['azul', 'amarela', 'branca', 'cinza', 'rosa', 'verde', 'unica'];
/** A primeira cor de cada lista dá a ordem das questões e o endereço delas. */
const CORES_DA_OAB: Cor[] = ['branca', 'verde', 'amarela', 'azul', 'unica'];
export type Numeros = Partial<Record<Cor, number>>;

/** O que a página de gabarito precisa de cada questão. Fica em /provas/enem-2026.json e /provas/oab-46-exame.json. */
export interface ItemDaProva {
  slug: string;
  numeros: Numeros;
  resposta: string;
  anulada: boolean;
  disciplina: string;
  topicos: string[];
}

/** "ano" é a parte do endereço que identifica a prova: "2026" no ENEM, "46-exame" na OAB. */
export interface Prova {
  instituicao: string;
  ano: string;
  anos: { ano: string; cor: Cor }[];
  questoes: ItemDaProva[];
}

/** As provas de cada ano, para a aba Provas. Fica em /provas/indice.json. */
export interface ProvasDoSite {
  instituicao: string;
  anos: { ano: string; questoes: number; cores: Cor[]; aplicada: string }[];
}

export const ARQUIVO_DAS_PROVAS = '/provas/indice.json';

export const TITULO_DAS_PROVAS = 'Provas com gabarito';

/** "ENEM 2026" ou "46º Exame da OAB" */
export function nomeDaProva({ instituicao, ano }: Pick<Prova, 'instituicao' | 'ano'>): string {
  return ehOab(instituicao) ? `${Number.parseInt(ano)}º Exame da OAB` : `${instituicao} ${ano}`;
}

/** "do ENEM" ou "da OAB" */
export function daInstituicao(instituicao: string): string {
  return `${ehOab(instituicao) ? 'da' : 'do'} ${instituicao}`;
}

/** Como o site chama cada edição da prova. */
export function edicao(instituicao: string): 'exame' | 'ano' {
  return ehOab(instituicao) ? 'exame' : 'ano';
}

function ehOab(instituicao: string): boolean {
  return instituicao.toUpperCase() === 'OAB';
}

/** "Prova azul", ou só "Prova" quando não há cor. */
export function nomeDaCor(cor: Cor): string {
  return cor === 'unica' ? 'Prova' : `Prova ${cor}`;
}

export function descricaoDasProvas(provas: ProvasDoSite[]): string {
  return `Provas ${lista(provas.map((p) => daInstituicao(p.instituicao)))} com gabarito oficial. Escolha a prova e a cor, e responda cada questão online, de graça.`;
}

export function rotaDaInstituicao(instituicao: string): string {
  return `/provas/${instituicao.toLowerCase()}`;
}

export function tituloDaInstituicao({ instituicao }: ProvasDoSite): string {
  return `Provas ${daInstituicao(instituicao)}${ehOab(instituicao) ? ' (1ª fase)' : ''} com gabarito`;
}

export function descricaoDaInstituicao(provas: ProvasDoSite): string {
  return `Provas ${daInstituicao(provas.instituicao)}, ${anosDaInstituicao(provas)}: escolha o ${edicao(provas.instituicao)} e a cor, veja o gabarito oficial e responda cada questão online, de graça.`;
}

/** "de 2009 a 2026" ou "do 4º ao 47º Exame" */
export function anosDaInstituicao(provas: ProvasDoSite): string {
  const [ultimo, primeiro] = [provas.anos[0].ano, provas.anos.at(-1)!.ano];
  if (ehOab(provas.instituicao)) return `do ${Number.parseInt(primeiro)}º ao ${Number.parseInt(ultimo)}º Exame`;
  return primeiro === ultimo ? `de ${ultimo}` : `de ${primeiro} a ${ultimo}`;
}

type ComNumero = Pick<Questao, 'slug' | 'numeros' | 'ano' | 'instituicao'>;

/** A prova de uma questão, tirada do endereço: "oab/46-exame/questao-30-prova-branca". */
export function provaDaQuestao(q: ComNumero): Pick<Prova, 'instituicao' | 'ano'> {
  const [instituicao, ano] = q.slug?.split('/') ?? [];
  return ano ? { instituicao: instituicao.toUpperCase(), ano } : { instituicao: q.instituicao, ano: q.ano };
}

export function rotaDaQuestao(questao: Pick<Questao, 'id' | 'slug'>): string {
  return `/questoes/${questao.slug || questao.id}`;
}

export function rotaDoGabarito(instituicao: string, ano: string, cor: Cor): string {
  return `/questoes/${instituicao.toLowerCase()}/${ano}/gabarito${cor === 'unica' ? '' : `-prova-${cor}`}`;
}

export function arquivoDaProva(instituicao: string, ano: string): string {
  return `/provas/${instituicao.toLowerCase()}-${ano}.json`;
}

export function letra(resposta: string): string {
  return 'ABCDE'[Number(resposta)] ?? resposta;
}

export function idioma(slug: string | undefined): string {
  if (slug?.includes('-ingles-')) return 'inglês';
  if (slug?.includes('-espanhol-')) return 'espanhol';
  return '';
}

export function coresDe({ slug, numeros }: Pick<Questao, 'slug' | 'numeros'>): Cor[] {
  return (slug?.startsWith('oab/') ? CORES_DA_OAB : CORES).filter((cor) => numeros?.[cor]);
}

function lista(itens: string[]): string {
  return itens.length < 2 ? itens.join('') : `${itens.slice(0, -1).join(', ')} e ${itens.at(-1)}`;
}

/** "Questão 30 da prova azul do ENEM 2026" ou "Questão 30 do 10º Exame da OAB" */
export function nomeDaQuestao(q: ComNumero): string {
  const cor = coresDe(q)[0];
  const prova = nomeDaProva(provaDaQuestao(q));
  if (!cor) return `Questão do ${prova}`;
  const lingua = idioma(q.slug);
  return `Questão ${q.numeros![cor]}${lingua ? ` de ${lingua}` : ''}${cor === 'unica' ? '' : ` da prova ${cor}`} do ${prova}`;
}

/** "Esta é a questão 30 da prova azul, 38 da amarela, 27 da branca e 43 da verde." */
export function fraseDasCores(q: ComNumero): string {
  const cores = coresDe(q);
  if (cores.length < 2) return '';
  return `Esta é a questão ${lista(cores.map((c, i) => `${q.numeros![c]} da ${i ? '' : 'prova '}${c}`))}.`;
}

export function tituloDaQuestao(q: ComNumero & Pick<Questao, 'analise'>): string {
  const cores = coresDe(q);
  if (cores.length < 2) return `${nomeDaQuestao(q)}: gabarito${q.analise ? ' e análise' : ''}`;
  const lingua = idioma(q.slug);
  const numeros = lista(cores.map((c) => `${q.numeros![c]} ${c}`));
  return `Questão ${lingua ? `de ${lingua} ` : ''}${numeros} do ${nomeDaProva(provaDaQuestao(q))}: gabarito`;
}

export function descricaoDaQuestao(q: Questao): string {
  const comando = textoPuro(q.enunciado).split('\n').at(-1) ?? '';
  return cortar(`${nomeDaQuestao(q)}, com gabarito oficial${q.analise ? ' e análise' : ''}. ${comando}`, 160);
}

export function gabaritoDaQuestao(q: Pick<Questao, 'resposta' | 'anulada' | 'alternativas'>): string {
  return q.anulada ? 'Questão anulada' : `Alternativa ${letra(q.resposta)}`;
}

export function tituloDoGabarito(prova: Pick<Prova, 'instituicao' | 'ano'>, cor: Cor): string {
  return `${nomeDaCor(cor)} do ${nomeDaProva(prova)} com gabarito`;
}

export function descricaoDoGabarito(prova: Pick<Prova, 'instituicao' | 'ano'>, cor: Cor): string {
  return `Faça a ${nomeDaCor(cor).toLowerCase()} do ${nomeDaProva(prova)} online, com o tempo da prova real, ou veja o gabarito oficial de cada questão.`;
}

export function coresDaProva(prova: Prova): Cor[] {
  return (ehOab(prova.instituicao) ? CORES_DA_OAB : CORES).filter((cor) => prova.questoes.some((q) => q.numeros[cor]));
}

export interface DiaDaProva {
  numero: number;
  titulo: string;
  /** "5h30" */
  tempo: string;
  temLingua: boolean;
  /** Quantas questões a pessoa responde: só uma língua, e sem as anuladas. */
  total: number;
  questoes: ItemDaProva[];
}

/** As questões na ordem daquela cor, separadas por dia de prova. */
export function diasDaProva(prova: Prova, cor: Cor): DiaDaProva[] {
  const oab = ehOab(prova.instituicao);
  const ano = Number.parseInt(prova.ano);
  const doDia = (numero: number, de: number, ate: number) => {
    // Até 2016, Linguagens e a redação eram no 2º dia. O dia sem redação passou de 4h30 para 5h em 2018.
    const redacao = numero === (ano >= 2017 ? 1 : 2);
    const questoes = prova.questoes
      .filter((q) => (q.numeros[cor] ?? 0) >= de && q.numeros[cor]! <= ate)
      .sort((a, b) => a.numeros[cor]! - b.numeros[cor]! || (idioma(b.slug) > idioma(a.slug) ? 1 : -1));
    return {
      numero,
      titulo: oab ? 'Prova objetiva' : `${numero}º dia`,
      tempo: oab ? '5h' : redacao ? '5h30' : ano >= 2018 ? '5h' : '4h30',
      temLingua: questoes.some((q) => idioma(q.slug)),
      total: new Set(questoes.filter((q) => !q.anulada).map((q) => q.numeros[cor])).size,
      questoes,
    };
  };
  return [doDia(1, 1, 90), doDia(2, 91, 180)].filter((d) => d.questoes.length);
}

export function vizinhas(prova: Prova, slug: string): { anterior?: ItemDaProva; proxima?: ItemDaProva } {
  const i = prova.questoes.findIndex((q) => q.slug === slug);
  return i < 0 ? {} : { anterior: prova.questoes[i - 1], proxima: prova.questoes[i + 1] };
}

function textoPuro(markdown: string): string {
  return markdown
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&ast;/g, '*')
    .replace(/\$/g, '')
    .replace(/&#36;/g, '$')
    .replace(/[*_`#>]/g, ' ')
    .split('\n')
    .map((linha) => linha.replace(/\s+/g, ' ').trim())
    .filter(Boolean)
    .join('\n');
}

function cortar(texto: string, limite: number): string {
  if (texto.length <= limite) return texto;
  return texto.slice(0, texto.lastIndexOf(' ', limite - 1)).replace(/[,;:.]$/, '') + '…';
}
