import { Component, DestroyRef, OnInit, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CommonModule, Location, ViewportScroller } from '@angular/common';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { Questao } from '../../../../core/models/Question';
import { QuestionService } from '../../services/questionService';
import { QuestionCard } from '../../components/question-card/question-card'; 
import { Simulado, SimuladoService } from '../../../simulados/services/simulado';
import { Router } from '@angular/router';
import Swal from 'sweetalert2';
import { Auth } from '../../../../core/services/auth';
import { SimuladoAddQuestionModal } from '../../../simulados/components/simulado-add-question-modal/simulado-add-question-modal';
import { SimuladoCreateModal } from '../../../simulados/components/simulado-create-modal/simulado-create-modal';
import { EMPTY, catchError, map, switchMap, take } from 'rxjs';
import { MarkdownComponent } from 'ngx-markdown';
import { KatexPipe } from '../../../../shared/pipes/katex.pipe';
import { Cabecalho } from '../../../../core/services/titulo-da-pagina';
import {
  ItemDaProva, Prova, coresDaProva, daInstituicao, descricaoDaQuestao, fraseDasCores, gabaritoDaQuestao, nomeDaCor, nomeDaProva,
  nomeDaQuestao, provaDaQuestao, rotaDaInstituicao, rotaDaQuestao, rotaDoGabarito, tituloDaQuestao, vizinhas
} from '../../../../core/seo/questao-seo';

declare var bootstrap: any;

@Component({
  selector: 'app-question-detail',
  standalone: true,
  imports: [
    CommonModule, 
    RouterModule,
    QuestionCard,
    MarkdownComponent,
    KatexPipe,
    SimuladoAddQuestionModal, 
    SimuladoCreateModal
  ],
  templateUrl: './question-detail.html',
  styleUrls: ['./question-detail.css']
})
export class QuestionDetail implements OnInit {

  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private questionService = inject(QuestionService);
  private simuladoService = inject(SimuladoService);
  private authService = inject(Auth);
  private location = inject(Location); 
  private scroller = inject(ViewportScroller);
  private cabecalho = inject(Cabecalho);
  private destroyRef = inject(DestroyRef);

  readonly nomeDaQuestao = nomeDaQuestao;
  readonly fraseDasCores = fraseDasCores;
  readonly gabaritoDaQuestao = gabaritoDaQuestao;
  readonly rotaDaQuestao = rotaDaQuestao;
  readonly rotaDoGabarito = rotaDoGabarito;
  readonly rotaDaInstituicao = rotaDaInstituicao;
  readonly coresDaProva = coresDaProva;
  readonly daInstituicao = daInstituicao;
  readonly nomeDaCor = nomeDaCor;
  readonly nomeDaProva = nomeDaProva;

  prova: Prova | null = null;
  anterior?: ItemDaProva;
  proxima?: ItemDaProva;

  questao: Questao | null = null;
  isLoading = true;

  // Controle local da resposta
  alternativaSelecionada: string | null = null; 
  mostrarResultado = false;
  ehCorreto = false;

  // Variáveis para o Modal
  exibirModalSelecao = false;
  exibirModalCriacao = false;
  questaoSelecionadaId: string | null = null;

  get logado(): boolean {
    return this.authService.isLoggedIn();
  }

  ngOnInit(): void {
    // A mesma tela continua aberta ao passar para a questão anterior ou a próxima
    this.route.paramMap.pipe(
      map((p) => p.get('id') ?? `${p.get('instituicao')}/${p.get('ano')}/${p.get('nome')}`),
      switchMap((chave) => {
        this.comecar(chave);
        const busca = chave.includes('/')
          ? this.questionService.getQuestaoBySlug(chave)
          : this.questionService.getQuestaoById(chave);
        return busca.pipe(catchError((err) => {
          console.error('Erro ao buscar questão:', err);
          if (!this.questao) this.avisarNaoEncontrada();
          return EMPTY;
        }));
      }),
      takeUntilDestroyed(this.destroyRef)
    ).subscribe((questao) => this.mostrar(questao));
  }

  private comecar(chave: string): void {
    this.scroller.scrollToPosition([0, 0]);
    this.questao = null;
    this.isLoading = true;
    this.prova = null;
    this.anterior = this.proxima = undefined;
    this.alternativaSelecionada = null;
    this.mostrarResultado = false;
    this.ehCorreto = false;

    // Quem chega pelo Google já recebe a questão dentro da página, sem esperar a API
    const pronta = this.questaoDaPagina();
    if (pronta?.slug === chave) this.mostrar(pronta);
  }

  private mostrar(questao: Questao): void {
    this.questao = questao;
    this.isLoading = false;
    this.cabecalho.definir(
      `${questao.numeros ? tituloDaQuestao(questao) : `Questão de ${questao.disciplina}, ${questao.instituicao} ${questao.ano}`} | StudyHub`,
      descricaoDaQuestao(questao),
      rotaDaQuestao(questao)
    );

    if (!questao.slug || this.prova) return;
    const slug = questao.slug;
    const { instituicao, ano } = provaDaQuestao(questao);
    this.questionService.getProva(instituicao, ano).pipe(take(1)).subscribe({
      next: (prova) => {
        if (this.questao?.slug !== slug) return;
        this.prova = prova;
        ({ anterior: this.anterior, proxima: this.proxima } = vizinhas(prova, slug));
      },
      error: () => {} // Sem o arquivo da prova, só não aparecem os links para as outras questões
    });
  }

  private questaoDaPagina(): Questao | null {
    const texto = document.getElementById('questao-da-pagina')?.textContent;
    return texto ? JSON.parse(texto) : null;
  }

  private avisarNaoEncontrada(): void {
    this.isLoading = false;
    Swal.fire({
      icon: 'error',
      title: 'Questão não encontrada',
      text: 'O link que você acessou não existe ou foi removido.'
    }).then(() => this.router.navigate(['/questoes']));
  }

  // Função chamada pelo botão responder
  verificarResposta(): void {
    if (!this.questao || this.alternativaSelecionada === null) return;
    
    // Calcula o resultado
    this.ehCorreto = (this.alternativaSelecionada === this.questao.resposta);
    
    // Ativa os visuais no componente filho via [Inputs]
    this.mostrarResultado = true;
  }

  voltar(): void {
    this.location.back();
  }

  abrirModalSimulado() {
    if (!this.questao) return;

    // 1. Verificação de Login
    const token = this.authService.getToken();
    if (!token) {
      this.exibirAvisoLogin();
      return;
    }

    // 2. Apenas ativa a flag. O componente interno cuidará do resto!
    this.questaoSelecionadaId = this.questao.id;
    this.exibirModalSelecao = true;
  }

  adicionarAoSimulado(simulado: Simulado) {
    this.exibirModalSelecao = false;
    this.questaoSelecionadaId = null;
  }
  
  irParaCriarSimulado() {
    this.exibirModalSelecao = false;
    this.exibirModalCriacao = true;
  }

  onSimuladoCriado(dados: any) {
    this.exibirModalCriacao = false;
    Swal.fire('Sucesso!', 'Simulado criado. Agora você pode adicionar a questão.', 'success');
  }

  private exibirAvisoLogin() {
    Swal.fire({
      title: 'Login necessário',
      text: 'Você precisa estar logado para salvar questões.',
      icon: 'info',
      showCancelButton: true,
      confirmButtonText: 'Fazer Login'
    }).then((result) => {
      if (result.isConfirmed) this.router.navigate(['/auth/login']);
    });
  }
}