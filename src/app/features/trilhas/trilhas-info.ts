/** Formato de um simulado. As questões são sorteadas pela API, que usa o mesmo slug. */
export interface ProvaInfo {
  slug: string;
  titulo: string;
  detalhe: string;
}

/** Uma aplicação da prova que já tem data, para a pessoa não precisar digitar. */
export interface DataDeProva {
  titulo: string;
  data: string; // YYYY-MM-DD
  /** Explicação de uma data que ainda não é oficial. */
  aviso?: string;
}

export interface TrilhaInfo {
  slug: string;
  area: string;
  titulo: string;
  descricao: string;
  /** Cor da trilha; precisa ter contraste com texto branco. */
  cor: string;
  /** Número de matérias, uma parada no desenho do caminho. */
  materias: number;
  /** Cursos que usam a trilha, quando o título não diz todos. */
  inclui?: string;
  /** Texto usado para procurar aulas no YouTube quando o tema não tem uma cadastrada. */
  busca: string;
  /** Convite para o simulado, na página da trilha. */
  chamadaSimulado: string;
  /** Como o simulado divide as questões. */
  divisaoSimulado: string;
  provas: ProvaInfo[];
  /** Acerto mínimo na prova, quando existe. */
  acertoMinimo?: number;
  /** Próximas provas. As que já passaram somem sozinhas. */
  datas?: DataDeProva[];
}

/** Trilhas de uma prova só, na ordem em que aparecem na tela. O conteúdo de cada uma vem da API. */
export const TRILHAS: TrilhaInfo[] = [
  {
    slug: 'oab',
    area: 'Direito',
    titulo: 'OAB 1ª fase',
    descricao: 'As 20 disciplinas da prova divididas em temas, com questões reais da FGV e cronograma até o dia do exame.',
    cor: '#9f1239',
    materias: 20,
    busca: 'OAB',
    chamadaSimulado: 'Você passaria na OAB hoje?',
    divisaoSimulado: 'Cada matéria tem o mesmo número de questões da prova.',
    provas: [{ slug: 'prova', titulo: 'Simulado OAB', detalhe: '80 questões em 5 horas. Para passar, acerte pelo menos 40.' }],
    acertoMinimo: 50,
    datas: [
      { titulo: '48º Exame', data: '2027-01-10' },
      { titulo: '49º Exame', data: '2027-05-09' }
    ]
  },
  {
    slug: 'enem',
    area: 'Vestibulares',
    titulo: 'ENEM',
    descricao: 'As quatro áreas separadas por matéria e tema, com questões de provas anteriores.',
    cor: '#1d4ed8',
    materias: 13,
    busca: 'ENEM',
    chamadaSimulado: 'Teste seu ritmo para o ENEM',
    divisaoSimulado: 'São 45 questões de cada área, como na prova. A redação não entra, e o resultado é em acertos, não na nota do ENEM.',
    provas: [
      { slug: 'dia-1-ingles', titulo: '1º dia, com inglês', detalhe: '90 questões de Linguagens e Humanas em 5h30, o tempo da prova com a redação.' },
      { slug: 'dia-1-espanhol', titulo: '1º dia, com espanhol', detalhe: '90 questões de Linguagens e Humanas em 5h30, o tempo da prova com a redação.' },
      { slug: 'dia-2', titulo: '2º dia', detalhe: '90 questões de Natureza e Matemática em 5 horas.' }
    ],
    // Trocar pela data oficial quando sair o edital (em 2026, saiu em maio)
    datas: [{ titulo: 'ENEM', data: '2027-11-07', aviso: 'O Inep ainda não confirmou a data. Esta é a previsão, com base nos anos anteriores.' }]
  },
  {
    slug: 'concursos',
    area: 'Concursos',
    titulo: 'Concursos',
    descricao: 'Raciocínio lógico, português, direito e TI, as matérias que se repetem entre as bancas.',
    cor: '#0f766e',
    materias: 5,
    busca: 'concurso',
    chamadaSimulado: 'Teste seu nível para concursos',
    divisaoSimulado: 'As cinco matérias da trilha entram. Cada banca tem seu formato, então este é um treino geral.',
    provas: [{ slug: 'geral', titulo: 'Simulado Concursos', detalhe: '50 questões em 3 horas.' }]
  }
];

/** Cor do curso superior, a mesma nas páginas de todos os cursos. */
export const COR_DO_CURSO = '#5b21b6';

/** Cursos superiores: a pessoa escolhe as matérias do semestre, e cada uma tem a sua prova. */
export const CURSOS: TrilhaInfo[] = [
  {
    slug: 'direito',
    area: 'Curso superior',
    titulo: 'Direito',
    descricao: 'Do começo do curso às matérias da OAB, com questões separadas por tema.',
    cor: COR_DO_CURSO,
    materias: 26,
    busca: 'direito',
    chamadaSimulado: 'Teste o que você já sabe',
    divisaoSimulado: '',
    provas: []
  },
  {
    // Endereço do primeiro curso de TI: o progresso e os planos das pessoas são guardados com ele
    slug: 'engenharia-de-software',
    area: 'Curso superior',
    titulo: 'Tecnologia da Informação (TI)',
    descricao: 'Programação, banco de dados, redes, nuvem, inteligência artificial e outras matérias dos cursos de TI.',
    cor: COR_DO_CURSO,
    materias: 27,
    inclui: 'Engenharia de Software, Ciência da Computação, Sistemas de Informação, ADS e outros',
    busca: 'informática',
    chamadaSimulado: 'Teste o que você já sabe',
    divisaoSimulado: '',
    provas: []
  },
  {
    slug: 'administracao',
    area: 'Curso superior',
    titulo: 'Administração',
    descricao: 'Teorias da administração, marketing, finanças, contabilidade, pessoas, produção e legislação, com questões por tema.',
    cor: COR_DO_CURSO,
    materias: 13,
    busca: 'administração',
    chamadaSimulado: 'Teste o que você já sabe',
    divisaoSimulado: '',
    provas: []
  }
];

export const TODAS_AS_TRILHAS = [...TRILHAS, ...CURSOS];

export interface SimuladoDescrito {
  titulo: string;
  rota: string[];
  provaAntiga: boolean;
}

/** Título e endereço de um simulado do plano. A OAB e o ENEM têm provas antigas no site para a reta final. */
export function descreverSimulado(trilha: string, { parte, retaFinal }: { parte: number; retaFinal: boolean }): SimuladoDescrito {
  const provaAntiga = retaFinal && ['oab', 'enem'].includes(trilha);
  const dia = parte ? `, ${parte}º dia` : '';
  return provaAntiga
    ? { titulo: `Prova antiga completa${dia}`, rota: ['/provas', trilha], provaAntiga }
    : { titulo: `Simulado${dia}`, rota: ['/trilhas', trilha, 'simulado'], provaAntiga };
}

export function buscarTrilhaInfo(slug: string | null): TrilhaInfo | undefined {
  return TODAS_AS_TRILHAS.find((t) => t.slug === slug);
}

export function ehCurso(slug: string): boolean {
  return CURSOS.some((c) => c.slug === slug);
}
