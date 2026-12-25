export interface TrilhaInfo {
  slug: string;
  area: string;
  titulo: string;
  descricao: string;
  /** Texto usado para procurar aulas no YouTube quando o tema não tem uma cadastrada. */
  busca: string;
  /** Acerto mínimo na prova, quando existe. */
  acertoMinimo?: number;
}

/** Trilhas na ordem em que aparecem na tela. O conteúdo de cada uma vem da API. */
export const TRILHAS: TrilhaInfo[] = [
  {
    slug: 'oab',
    area: 'Direito',
    titulo: 'OAB 1ª fase',
    descricao: 'As 20 disciplinas da prova divididas em temas, com questões reais da FGV e cronograma até o dia do exame.',
    busca: 'OAB',
    acertoMinimo: 50
  },
  {
    slug: 'enem',
    area: 'Vestibulares',
    titulo: 'ENEM',
    descricao: 'As quatro áreas separadas por matéria e tema, com questões de provas anteriores.',
    busca: 'ENEM'
  },
  {
    slug: 'concursos',
    area: 'Concursos',
    titulo: 'Concursos',
    descricao: 'Raciocínio lógico, português, direito e TI, as matérias que se repetem entre as bancas.',
    busca: 'concurso'
  },
  {
    slug: 'engenharia-de-software',
    area: 'Tecnologia',
    titulo: 'Engenharia de Software',
    descricao: 'Arquitetura, requisitos, gestão de projetos, segurança, Flutter, C#, C e bancos NoSQL.',
    busca: 'engenharia de software'
  },
  {
    slug: 'jogos-digitais',
    area: 'Tecnologia',
    titulo: 'Jogos Digitais',
    descricao: 'Game design, Construct, cenários e personagens, arte digital e som.',
    busca: 'jogos digitais'
  }
];

export function buscarTrilhaInfo(slug: string | null): TrilhaInfo | undefined {
  return TRILHAS.find((t) => t.slug === slug);
}
