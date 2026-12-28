import { Component, OnInit, inject } from '@angular/core';
import { ViewportScroller } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { Auth } from '../../../../core/services/auth';
import { QuestionService } from '../../../questions/services/questionService';
import { TrilhaService } from '../../../trilhas/services/trilha-service';
import { COR_DO_CURSO, DataDeProva, TRILHAS } from '../../../trilhas/trilhas-info';

/** Alguns dos primeiros temas de cada trilha, para o desenho do caminho. */
const TEMAS: Record<string, { titulo: string; materia: string }[]> = {
  enem: [
    { titulo: 'Interpretação de texto', materia: 'Língua Portuguesa' },
    { titulo: 'Antiguidade', materia: 'História' },
    { titulo: 'Cartografia', materia: 'Geografia' }
  ],
  oab: [
    { titulo: 'Atividade da advocacia e mandato', materia: 'Ética Profissional' },
    { titulo: 'Direitos e prerrogativas', materia: 'Ética Profissional' },
    { titulo: 'Inscrição na OAB e estágio', materia: 'Ética Profissional' }
  ],
  concursos: [
    { titulo: 'Proposições e tabela-verdade', materia: 'Raciocínio Lógico' },
    { titulo: 'Interpretação de texto', materia: 'Língua Portuguesa' },
    { titulo: 'Licitações e contratos', materia: 'Direito Administrativo' }
  ],
  'curso-superior': [
    { titulo: 'Controle de constitucionalidade', materia: 'Direito Constitucional' },
    { titulo: 'Contratos em espécie', materia: 'Direito Civil' },
    { titulo: 'Crimes contra a vida', materia: 'Direito Penal' }
  ]
};

/** Uma aba da abertura e para onde vão os botões dela. */
interface Aba {
  slug: string;
  titulo: string;
  cor: string;
  datas?: DataDeProva[];
  plano: { rota: string; prova?: string };
  amostra: string;
}

const ABAS: Aba[] = [
  ...TRILHAS.map((t) => ({ ...t, plano: { rota: '/plano', prova: t.slug }, amostra: t.slug }))
    .sort((a, b) => Number(b.slug === 'enem') - Number(a.slug === 'enem')),
  { slug: 'curso-superior', titulo: 'Curso superior', cor: COR_DO_CURSO, plano: { rota: '/trilhas/curso-superior' }, amostra: 'direito' }
];

@Component({
  selector: 'app-home',
  imports: [RouterModule],
  templateUrl: './home.html',
  styleUrl: './home.css',
})
export class Home implements OnInit {
  private router = inject(Router);
  private questionService = inject(QuestionService);
  private scroller = inject(ViewportScroller);

  readonly logado = inject(Auth).isLoggedIn();
  readonly trilhas = ABAS;
  trilha = ABAS[0];

  readonly recursos = [
    {
      titulo: 'Saiba o que estudar hoje',
      texto: 'Informe a data da prova. O StudyHub divide os temas pelos dias que faltam e mostra a sua lista de cada dia.',
      imagem: 'telas/plano', celular: { largura: 680, altura: 1118 }, largura: 1160, altura: 437,
      alt: 'Plano de hoje da OAB, com 3 temas para estudar e 45 dias para a prova'
    },
    {
      titulo: 'Lembre do que já estudou',
      texto: 'São mais de 1.300 flashcards prontos. O que você esquece volta logo; o que você lembra demora mais a voltar.',
      imagem: 'telas/flashcard', celular: { largura: 780, altura: 782 }, largura: 1160, altura: 624,
      alt: 'Flashcard de Direito com a resposta aberta e os botões Não lembrei, Foi difícil e Lembrei'
    },
    {
      titulo: 'Treine no formato da prova',
      texto: 'Faça simulados com o tempo da OAB e do ENEM. No fim, veja os acertos por matéria e os temas para reforçar.',
      imagem: 'telas/simulado', celular: { largura: 780, altura: 1280 }, largura: 1160, altura: 852,
      alt: 'Resultado de um simulado da OAB, com o total de acertos e o desempenho por matéria'
    }
  ];

  ngOnInit(): void {
    this.scroller.scrollToPosition([0, 0]);
    this.questionService.cachedFilters = null;
    this.questionService.cachedPage = 0;
    this.questionService.cachedScroll = 0;
    this.questionService.lastResponse = null;
  }

  escolher(trilha: Aba, evento: Event): void {
    this.trilha = trilha;
    // No celular, a aba pode estar cortada na borda
    (evento.currentTarget as HTMLElement).scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
  }

  get temas() {
    return TEMAS[this.trilha.slug] ?? [];
  }

  get diaDaProva(): string {
    const proxima = this.trilha.datas?.find((d) => d.data >= TrilhaService.dataLocal());
    if (!proxima) return 'Na data que você marcar';
    const data = TrilhaService.escreverData(proxima.data, proxima.aviso ? { month: 'long', year: 'numeric' } : { day: 'numeric', month: 'long' });
    return proxima.aviso ? data[0].toUpperCase() + data.slice(1) : `${proxima.titulo}, ${data}`;
  }

  buscarQuestoes(termo: string, event: Event): void {
    event.preventDefault();
    const termoLimpo = termo.trim();
    this.router.navigate(['/questoes'], { queryParams: termoLimpo ? { termo: termoLimpo } : {} });
  }
}
