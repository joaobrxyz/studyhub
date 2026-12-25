export interface TrilhaInfo {
  slug: string;
  area: string;
  titulo: string;
  descricao: string;
  /** Cor da trilha; precisa ter contraste com texto branco. */
  cor: string;
  /** Número de matérias, uma parada no desenho do caminho. */
  materias: number;
  /** Texto usado para procurar aulas no YouTube quando o tema não tem uma cadastrada. */
  busca: string;
  /** Regras da prova, para as trilhas que têm simulado no formato dela. */
  prova?: { nome: string; questoes: number; horas: number; acertosParaPassar: number };
}

/** Trilhas na ordem em que aparecem na tela. O conteúdo de cada uma vem da API. */
export const TRILHAS: TrilhaInfo[] = [
  {
    slug: 'oab',
    area: 'Direito',
    titulo: 'OAB 1ª fase',
    descricao: 'As 20 disciplinas da prova divididas em temas, com questões reais da FGV e cronograma até o dia do exame.',
    cor: '#9f1239',
    materias: 20,
    busca: 'OAB',
    prova: { nome: 'OAB', questoes: 80, horas: 5, acertosParaPassar: 40 }
  },
  {
    slug: 'enem',
    area: 'Vestibulares',
    titulo: 'ENEM',
    descricao: 'As quatro áreas separadas por matéria e tema, com questões de provas anteriores.',
    cor: '#1d4ed8',
    materias: 13,
    busca: 'ENEM'
  },
  {
    slug: 'concursos',
    area: 'Concursos',
    titulo: 'Concursos',
    descricao: 'Raciocínio lógico, português, direito e TI, as matérias que se repetem entre as bancas.',
    cor: '#0f766e',
    materias: 5,
    busca: 'concurso'
  },
  {
    slug: 'engenharia-de-software',
    area: 'Tecnologia',
    titulo: 'Engenharia de Software',
    descricao: 'Arquitetura, requisitos, gestão de projetos, segurança, Flutter, C#, C e bancos NoSQL.',
    cor: '#5b21b6',
    materias: 9,
    busca: 'engenharia de software'
  },
  {
    slug: 'jogos-digitais',
    area: 'Tecnologia',
    titulo: 'Jogos Digitais',
    descricao: 'Game design, Construct, cenários e personagens, arte digital e som.',
    cor: '#b45309',
    materias: 4,
    busca: 'jogos digitais'
  }
];

export function buscarTrilhaInfo(slug: string | null): TrilhaInfo | undefined {
  return TRILHAS.find((t) => t.slug === slug);
}
