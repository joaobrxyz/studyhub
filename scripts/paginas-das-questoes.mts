// Roda depois do "ng build", na publicação do site. O Google recebe cada questão com o texto
// já no HTML, em vez de uma página vazia que depende do JavaScript.
//
// Gera, dentro de dist/studyhub/browser:
//   questoes/enem/2026/questao-30-prova-azul/index.html   uma página por questão com endereço
//   questoes/enem/2026/gabarito-prova-azul/index.html     o gabarito de cada cor
//   questoes/oab/46-exame/...                             o mesmo para os exames da OAB
//   provas/index.html e provas/enem/index.html            as instituições, e os anos e cores de cada uma
//   gabarito-oab-48/index.html                            o gabarito do 48º Exame, com as respostas quando saírem
//   provas/*.json                                         os dados que o site usa nessas páginas
//   sitemap.xml                                           o sitemap do site mais todas elas
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import katex from 'katex';
import { marked } from 'marked';
import type { Questao } from '../src/app/core/models/Question';
import {
  ARQUIVO_DAS_PROVAS, SITE, coresDaProva, TITULO_DAS_PROVAS, anosDaInstituicao, descricaoDaInstituicao,
  descricaoDasProvas, rotaDaInstituicao, tituloDaInstituicao, descricaoDaQuestao, descricaoDoGabarito, diasDaProva, fraseDasCores, gabaritoDaQuestao, idioma,
  coresDe, daInstituicao, edicao, nomeDaCor, nomeDaProva, provaDaQuestao,
  letra, nomeDaQuestao, arquivoDaProva, rotaDaQuestao, rotaDoGabarito, tituloDaQuestao, tituloDoGabarito, vizinhas,
} from '../src/app/core/seo/questao-seo.ts';
import {
  ARQUIVO_DO_GABARITO_OAB, CORES_DO_CADERNO, DATAS_DO_EXAME, DESCRICAO_DO_GABARITO_OAB, PERGUNTAS, ROTA_DO_GABARITO_OAB, TITULO_DO_GABARITO_OAB,
  erroNoGabarito, gabaritoPublicado,
} from '../src/app/core/seo/gabarito-oab.ts';
import type { GabaritoOab } from '../src/app/core/seo/gabarito-oab.ts';
import type { Cor, Prova, ProvasDoSite } from '../src/app/core/seo/questao-seo.ts';

const API = process.env['API_URL'] ?? 'https://api.studyhub.com.br';
const SAIDA = 'dist/studyhub/browser';
/** O nome no site e o campo "instituicao" das questões na API. */
const INSTITUICOES = [['ENEM', 'ENEM'], ['OAB', 'OAB - FGV']];

type ComEndereco = Questao & Required<Pick<Questao, 'slug' | 'numeros'>>;

const modelo = readFileSync(join(SAIDA, 'index.html'), 'utf8');
const enderecos: string[] = [];
const provas: ProvasDoSite[] = [];

for (const [instituicao, naApi] of INSTITUICOES) {
  const todas = (await buscar(naApi)).filter((q): q is ComEndereco => !!q.slug && !!q.numeros);
  const porAno = Map.groupBy(todas, (q) => provaDaQuestao(q).ano);
  const nomes = [...porAno.keys()].sort((a, b) => Number.parseInt(b) - Number.parseInt(a));
  const anos = nomes.map((ano) => ({ ano, cor: coresDe(porAno.get(ano)![0])[0] }));

  if (anos.length) provas.push({ instituicao, anos: [] });

  for (const { ano, cor: principal } of anos) {
    const questoes = porAno.get(ano)!.sort((a, b) => a.numeros[principal]! - b.numeros[principal]! || (a.slug < b.slug ? 1 : -1));
    const prova: Prova = {
      instituicao, ano, anos,
      questoes: questoes.map((q) => ({
        slug: q.slug, numeros: q.numeros, resposta: q.resposta, anulada: !!q.anulada, disciplina: q.disciplina,
        topicos: (q.topicos ?? []).slice(0, 3),
      })),
    };
    gravar(arquivoDaProva(instituicao, ano), JSON.stringify(prova));
    provas.at(-1)!.anos.push({ ano, questoes: questoes.length, cores: coresDaProva(prova), aplicada: questoes[0].ano });
    for (const cor of coresDaProva(prova)) paginaDoGabarito(prova, cor);
    for (const q of questoes) paginaDaQuestao(q, prova);
    console.log(`${nomeDaProva(prova)}: ${questoes.length} questões, provas ${coresDaProva(prova).join(', ')}`);
  }
}

gravar(ARQUIVO_DAS_PROVAS, JSON.stringify(provas));
if (provas.length) paginaDasProvas();
provas.forEach(paginaDaInstituicao);
paginaDoGabaritoDaOab();

const sitemap = readFileSync(join(SAIDA, 'sitemap.xml'), 'utf8');
gravar('/sitemap.xml', sitemap.replace('</urlset>', enderecos.map((e) => `  <url><loc>${SITE}${e}</loc></url>\n`).join('') + '</urlset>'));
console.log(`${enderecos.length} páginas geradas`);

function paginaDasProvas(): void {
  gravarPagina({
    titulo: TITULO_DAS_PROVAS,
    descricao: descricaoDasProvas(provas),
    caminho: '/provas',
    extra: dentroDaPagina(ARQUIVO_DAS_PROVAS, provas),
    trilha: [],
    corpo: `
<h1 class="h3 fw-bold">${TITULO_DAS_PROVAS}</h1>
<p>Escolha a prova que você vai fazer.</p>
<ul class="list-unstyled">${provas.map((p) => `
<li class="card border-0 shadow-sm rounded-4 p-4 mb-3"><a class="h5 fw-bold mb-1" href="${rotaDaInstituicao(p.instituicao)}">${p.instituicao}</a><span class="small text-muted">Provas ${anosDaInstituicao(p)}</span></li>`).join('')}
</ul>`,
  });
}

function paginaDoGabaritoDaOab(): void {
  const gabarito: GabaritoOab = JSON.parse(readFileSync(join(SAIDA, ARQUIVO_DO_GABARITO_OAB), 'utf8'));
  const erro = erroNoGabarito(gabarito);
  if (erro) throw new Error(erro);
  const respostas = CORES_DO_CADERNO.filter((cor) => gabarito[cor]).map((cor) => `
<h2 class="h5 fw-bold mt-4">Gabarito da prova ${cor}</h2>
<p>${[...gabarito[cor]].map((l, i) => `${i + 1}${l === 'X' ? ' anulada' : l}`).join(', ')}</p>`);

  gravarPagina({
    titulo: TITULO_DO_GABARITO_OAB,
    descricao: DESCRICAO_DO_GABARITO_OAB,
    caminho: ROTA_DO_GABARITO_OAB,
    trilha: [['OAB', rotaDaInstituicao('OAB')], ['Gabarito da OAB 48', ROTA_DO_GABARITO_OAB]],
    corpo: `
<h1 class="h3 fw-bold">Gabarito da OAB 48</h1>
<p>${gabaritoPublicado(gabarito)
    ? 'Escolha a cor do seu caderno, marque o que você respondeu e veja quantas acertou.'
    : 'A prova é no domingo, 10 de janeiro, das 13h às 18h. O gabarito preliminar sai no mesmo dia, até as 22h.'}</p>
${respostas.join('')}
<h2 class="h5 fw-bold mt-4">Datas do 48º Exame</h2>
<ul>${DATAS_DO_EXAME.map((d) => `<li><strong>${d.data}</strong>: ${d.texto}</li>`).join('')}</ul>
<h2 class="h5 fw-bold mt-4">Dúvidas sobre o gabarito</h2>
${PERGUNTAS.map((p) => `<h3 class="h6 fw-bold">${p.pergunta}</h3><p>${p.resposta}</p>`).join('')}
<p><a href="/provas/oab">Provas antigas da OAB com gabarito</a></p>`,
  });
}

function paginaDaInstituicao(p: ProvasDoSite): void {
  gravarPagina({
    titulo: tituloDaInstituicao(p),
    descricao: descricaoDaInstituicao(p),
    caminho: rotaDaInstituicao(p.instituicao),
    extra: dentroDaPagina(ARQUIVO_DAS_PROVAS, provas),
    trilha: [[p.instituicao, rotaDaInstituicao(p.instituicao)]],
    corpo: `
<p class="mb-2"><a href="/provas">Todas as provas</a></p>
<h1 class="h3 fw-bold">${tituloDaInstituicao(p)}</h1>
<p>Escolha o ${edicao(p.instituicao)} para fazer a prova ou ver o gabarito.</p>
${p.instituicao === 'OAB' ? `<p><a href="${ROTA_DO_GABARITO_OAB}">Gabarito da OAB 48: confira sua nota na prova de 10 de janeiro</a></p>` : ''}
<ul class="list-unstyled card border-0 shadow-sm rounded-4 px-4 py-2">${p.anos.map((a) => `
<li class="py-3"><h2 class="h5 fw-bold mb-1">${nomeDaProva({ instituicao: p.instituicao, ano: a.ano })}</h2><p class="small text-muted mb-2">${a.questoes} questões${a.ano === a.aplicada ? '' : `, ${a.aplicada}`}</p>
${a.cores.map((c) => `<a class="me-3" href="${rotaDoGabarito(p.instituicao, a.ano, c)}">${nomeDaCor(c)}</a>`).join('')}</li>`).join('')}
</ul>`,
  });
}

function paginaDaQuestao(q: ComEndereco, prova: Prova): void {
  const { anterior, proxima } = vizinhas(prova, q.slug);
  const frase = fraseDasCores(q);
  const alternativas = q.alternativas.map((a) => {
    const [l, ...resto] = a.split(') ');
    return `<li class="d-flex gap-2 border rounded-3 p-3 mb-3"><strong>${escapar(l)})</strong><div>${html(resto.join(') '))}</div></li>`;
  });

  gravarPagina({
    titulo: tituloDaQuestao(q),
    descricao: descricaoDaQuestao(q),
    caminho: rotaDaQuestao(q),
    trilha: [[prova.instituicao, rotaDaInstituicao(prova.instituicao)], [`Gabarito do ${nomeDaProva(prova)}`, rotaDoGabarito(prova.instituicao, prova.ano, coresDe(q)[0])], [nomeDaQuestao(q), rotaDaQuestao(q)]],
    // Sem isto, a questão sumiria da tela até a API responder
    extra: `<script type="application/json" id="questao-da-pagina">${JSON.stringify(q).replace(/</g, '\\u003c')}</script>`,
    corpo: `
<h1 class="h4 fw-bold mb-1">${escapar(nomeDaQuestao(q))}</h1>
${frase ? `<p class="text-muted small">${escapar(frase)}</p>` : ''}
<article class="card shadow-sm border-0 rounded-4"><div class="card-body p-4 p-md-5">
<p class="text-muted small">${escapar([q.disciplina, q.instituicao, q.ano].join(', '))}</p>
${html(q.enunciado.replace(/(Disponível em:.*)/gi, '<div class="small text-muted">$1</div>'))}
<ul class="list-unstyled mt-4 mb-0">${alternativas.join('')}</ul>
</div></article>
<details class="card border-0 shadow-sm rounded-4 mt-3 p-4">
<summary class="fw-bold">Ver gabarito${q.analise ? ' e análise' : ''}</summary>
<p class="mt-3 mb-0"><strong>Gabarito oficial:</strong> ${gabaritoDaQuestao(q)}</p>
${q.analise ? `<h2 class="h6 fw-bold mt-3">Análise da questão</h2>${html(q.analise)}
<p class="mb-0">A resolução completa faz parte do <a href="/premium">StudyHub premium</a>.</p>` : ''}
</details>
<nav class="mt-4" aria-label="Outras questões da prova">
<div class="d-flex justify-content-between gap-3">
${anterior ? `<a href="/questoes/${anterior.slug}">Questão anterior</a>` : ''}
${proxima ? `<a class="ms-auto" href="/questoes/${proxima.slug}">Próxima questão</a>` : ''}
</div>
<p class="small mt-3 mb-0">Gabarito do ${nomeDaProva(prova)}: ${coresDaProva(prova).map((c) => `<a href="${rotaDoGabarito(prova.instituicao, prova.ano, c)}">${nomeDaCor(c).toLowerCase()}</a>`).join(', ')}. <a href="${rotaDaInstituicao(prova.instituicao)}">Todas as provas ${daInstituicao(prova.instituicao)}</a></p>
</nav>`,
  });
}

function paginaDoGabarito(prova: Prova, cor: Cor): void {
  const { instituicao, ano } = prova;
  const outras = coresDaProva(prova).filter((c) => c !== cor);
  const titulo = tituloDoGabarito(prova, cor);
  const dias = diasDaProva(prova, cor).map((dia) => `
<section class="card border-0 shadow-sm rounded-4 p-3 p-md-4 mb-4">
<h2 class="h5 fw-bold mb-0">${dia.titulo}</h2><p class="small text-muted">${dia.total} questões, ${dia.tempo}</p>
<table class="table align-middle mb-0">
<thead><tr><th scope="col">Questão</th><th scope="col">Resposta</th><th scope="col">Assunto</th></tr></thead>
<tbody>${dia.questoes.map((q) => `
<tr><td><a href="/questoes/${q.slug}">Questão ${q.numeros[cor]}${idioma(q.slug) ? ` (${idioma(q.slug)})` : ''}</a></td><td class="fw-bold"><span hidden>${q.anulada ? 'Anulada' : letra(q.resposta)}</span></td><td class="small text-muted">${escapar(q.topicos.join(', '))}</td></tr>`).join('')}
</tbody></table>
</section>`);

  gravarPagina({
    titulo,
    descricao: descricaoDoGabarito(prova, cor),
    caminho: rotaDoGabarito(instituicao, ano, cor),
    extra: dentroDaPagina(arquivoDaProva(instituicao, ano), prova),
    trilha: [[instituicao, rotaDaInstituicao(instituicao)], [titulo, rotaDoGabarito(instituicao, ano, cor)]],
    corpo: `
<p class="mb-2"><a href="${rotaDaInstituicao(instituicao)}">Todas as provas ${daInstituicao(instituicao)}</a></p>
<h1 class="h3 fw-bold">${titulo}</h1>
<p>Faça a prova com o tempo real ou toque em uma questão para responder só ela. As respostas ficam escondidas até você pedir.</p>
${outras.length ? `<p>Sua prova é de outra cor? ${outras.map((c) => `<a class="me-3" href="${rotaDoGabarito(instituicao, ano, c)}">Prova ${c}</a>`).join('')}</p>` : ''}
${dias.join('')}
<nav aria-label="Outras provas"><h2 class="h6 fw-bold">Gabaritos de outros ${edicao(instituicao)}s</h2>
${prova.anos.filter((a) => a.ano !== ano).map((a) => `<a class="me-3" href="${rotaDoGabarito(instituicao, a.ano, a.cor)}">${nomeDaProva({ instituicao, ano: a.ano })}</a>`).join('')}
</nav>`,
  });
}

interface Pagina {
  titulo: string;
  descricao: string;
  caminho: string;
  trilha: [string, string][];
  corpo: string;
  extra?: string;
}

function gravarPagina(p: Pagina): void {
  const titulo = escapar(`${p.titulo} | StudyHub`);
  const descricao = escapar(p.descricao);
  const url = SITE + p.caminho;
  const trilha = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [['Provas', '/provas'], ...p.trilha].map(([name, caminho], i) => ({
      '@type': 'ListItem', position: i + 1, name, item: SITE + caminho,
    })),
  };
  const cabeca = `<link rel="canonical" href="${url}">
  <meta property="og:title" content="${titulo}">
  <meta property="og:description" content="${descricao}">
  <meta property="og:url" content="${url}">
  <script type="application/ld+json">${JSON.stringify(trilha).replace(/</g, '\\u003c')}</script>
</head>`;

  // Funções no replace: um "$" no texto da questão não pode virar comando de substituição
  let pagina = trocar(modelo, /<title>.*?<\/title>/, `<title>${titulo}</title>`);
  pagina = trocar(pagina, /<meta name="description" content="[^"]*">/, `<meta name="description" content="${descricao}">`);
  pagina = trocar(pagina, /<\/head>/, cabeca);
  pagina = trocar(pagina, /<app-root><\/app-root>/, `<app-root><main class="container p-4"><div class="row justify-content-center"><div class="col-lg-8">${p.corpo}
</div></div></main></app-root>${p.extra ?? ''}`);

  gravar(`${p.caminho}/index.html`, pagina);
  enderecos.push(p.caminho);
}

/** O arquivo de dados vai junto na página, para a tela não depender de outra busca. */
function dentroDaPagina(caminho: string, dados: unknown): string {
  return `<script type="application/json" id="arquivo-da-pagina" data-caminho="${caminho}">${JSON.stringify(dados).replace(/</g, '\\u003c')}</script>`;
}

function trocar(texto: string, onde: RegExp, novo: string): string {
  if (!onde.test(texto)) throw new Error(`O index.html mudou e não tem mais ${onde}`);
  return texto.replace(onde, () => novo);
}

function gravar(caminho: string, conteudo: string): void {
  const arquivo = join(SAIDA, caminho);
  mkdirSync(dirname(arquivo), { recursive: true });
  writeFileSync(arquivo, conteudo);
}

/** Markdown com fórmulas entre $...$, como no site. */
function html(markdown: string): string {
  const formulas: string[] = [];
  const marcado = markdown.replace(/\$(.*?)\$/g, (_, f: string) => `{{ktx:${formulas.push(f) - 1}}}`);
  return (marked.parse(marcado, { async: false }) as string)
    .replace(/<[^>]*>/g, (tag) => tag.replace(/{{ktx:(\d+)}}/g, (_, i) => escapar(formulas[+i])))
    .replace(/{{ktx:(\d+)}}/g, (_, i) =>
      katex.renderToString(formulas[+i].replace(/(\d),(?=\d)/g, '$1{,}'), { throwOnError: false, output: 'mathml', strict: false }))
    .replace(/<img /g, '<img class="img-fluid d-block mx-auto my-3" ');
}

function escapar(texto: string): string {
  return texto.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

async function buscar(instituicao: string): Promise<Questao[]> {
  const questoes: Questao[] = [];
  for (let page = 0, total = 1; page < total; page++) {
    const r = await pedir(`${API}/questoes?instituicao=${encodeURIComponent(instituicao)}&comAnalise=true&sort=id&size=200&page=${page}`);
    questoes.push(...r.content);
    total = r.totalPages;
  }
  return questoes;
}

// Se a API não responder, o script para com erro e a publicação não acontece. Publicar sem as
// páginas tiraria todas elas do ar, e o Google passaria a ver o site vazio de novo.
async function pedir(url: string): Promise<{ content: Questao[]; totalPages: number }> {
  for (let tentativa = 1; ; tentativa++) {
    try {
      const r = await fetch(url, { signal: AbortSignal.timeout(90_000) });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return await r.json();
    } catch (erro) {
      if (tentativa === 5) throw new Error(`A API não respondeu em ${url}`, { cause: erro });
      console.log(`Tentativa ${tentativa} falhou (${erro}). Tentando de novo.`);
      await new Promise((ok) => setTimeout(ok, 15_000));
    }
  }
}
