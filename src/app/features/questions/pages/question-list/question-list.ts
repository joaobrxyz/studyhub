import { Component, OnInit, inject, HostListener, ViewChild, ViewChildren, QueryList } from '@angular/core';
import { ViewportScroller, CommonModule } from '@angular/common'; 
import { ActivatedRoute, RouterModule, Router } from '@angular/router'; 
import { QuestionService } from '../../services/questionService';
import { Simulado, SimuladoService } from '../../../simulados/services/simulado';
import { PageableResponse, Questao, seloAnulada } from '../../../../core/models/Question'; 
import { rotaDaQuestao } from '../../../../core/seo/questao-seo';
import { QuestionFilter } from '../../components/question-filter/question-filter';
import { SimuladoCreateModal } from '../../../simulados/components/simulado-create-modal/simulado-create-modal';
import { SimuladoAddQuestionModal } from '../../../simulados/components/simulado-add-question-modal/simulado-add-question-modal';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { PaginationComponent } from '../../../../shared/components/pagination/pagination';
import { MarkdownComponent } from 'ngx-markdown';
import { RemoveImageMarkdownPipe } from '../../../../shared/pipes/remove-image-markdown-pipe';
import { KatexPipe } from '../../../../shared/pipes/katex.pipe';
import Swal from 'sweetalert2';
import { Auth } from '../../../../core/services/auth';
import { take } from 'rxjs';

// Permite usar o JS do Bootstrap diretamente
declare var bootstrap: any;

@Component({
  selector: 'app-question-list',
  standalone: true, 
  imports: [
    CommonModule, 
    RouterModule,
    FormsModule,
    QuestionFilter, 
    PaginationComponent,
    SimuladoCreateModal,
    SimuladoAddQuestionModal,
    MarkdownComponent,
    KatexPipe,
    RemoveImageMarkdownPipe
  ],
  templateUrl: './question-list.html',
  styleUrls: ['./question-list.css'] 
})
export class QuestionList implements OnInit { 

  private questionService = inject(QuestionService);
  private simuladoService = inject(SimuladoService);
  private authService = inject(Auth);
  private scroller = inject(ViewportScroller); 
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private isFirstLoad = true;
  isRestoring = false;
  isMobile: boolean = false;

  @ViewChild(QuestionFilter) filtroComponent!: QuestionFilter;
  @ViewChildren(QuestionFilter) filtros!: QueryList<QuestionFilter>;

  termoBuscaBarra: string | null = null;
  readonly seloAnulada = seloAnulada;
  readonly rotaDaQuestao = rotaDaQuestao;
  questoes: Questao[] = [];
  isLoading = true; 
  totalElements = 0;
  totalPages = 0;
  currentPage = 0; 
  pageSize = 10;   
  currentFilters: any = {};
  mostrarFiltrosMobile = false;

  // VARIÁVEIS PARA O MODAL DE SIMULADO
  questaoSelecionadaId: string | null = null;
  exibirModalSelecao = false;
  exibirModalCriacao = false;

  get isUserLoggedIn(): boolean {
    return !!this.authService.getToken(); 
  }

  @HostListener('window:resize')
  onResize() {
    this.checkScreenSize();
  }

  // 3. SALVA A ROLAGEM
  @HostListener('window:scroll')  
  onScroll() {
    // Só salva se NÃO estiver carregando E NÃO estiver restaurando
    if (!this.isLoading && !this.isRestoring) {
      this.questionService.cachedScroll = window.scrollY;
    }
  }

  // Função para abrir/fechar o filtro
  toggleFiltrosMobile() {
    this.mostrarFiltrosMobile = !this.mostrarFiltrosMobile;
  }

  ngOnInit(): void {
    this.route.queryParams.subscribe(params => {
      this.checkScreenSize();
      const termoUrl = params['termo'] || null;

      this.termoBuscaBarra = termoUrl;

      // Se for a primeira carga E tivermos cache, restauramos.
      if (this.isFirstLoad && this.questionService.lastResponse) {
        this.isFirstLoad = false; // Já carregou
        this.restoreFromCache();
      } 
      else {
        // Se NÃO for a primeira carga (ou seja, o usuário está pesquisando agora),
        // ou se não tiver cache, buscamos dados novos com base na URL.
        this.isFirstLoad = false;
        
        // Atualiza o filtro de termo com o que está na URL (pode ser null, o que é correto para limpar)
        this.currentFilters.termo = termoUrl;
        this.currentPage = 0;
        this.fetchQuestoes(); 
      }
    });
  }

  private checkScreenSize() {
    this.isMobile = window.innerWidth < 992; 
  }

  restoreFromCache() {
    // 1. ATIVA A TRAVA: "Pare de salvar o scroll, vou mexer nele agora"
    this.isRestoring = true; 
    this.isLoading = false;

    const response = this.questionService.lastResponse;
    if (response) {
        this.questoes = response.content;
        this.totalElements = response.totalElements;
        this.totalPages = response.totalPages;
        this.currentPage = response.number;
    }
    // Restaura os filtros que estavam salvos
    this.currentFilters = this.questionService.cachedFilters || {};

    // Guarda o valor localmente para garantir
    const posicaoDestino = this.questionService.cachedScroll;

    setTimeout(() => {
    // Itera por todos os componentes de filtro (PC e Mobile) e força a seleção em todos
      this.filtros.forEach(f => f.forcarSelecao(this.currentFilters));
    }, 50);

    // Primeiro Salto (Rápido)
    setTimeout(() => {
       window.scrollTo({ top: posicaoDestino, behavior: 'auto' });
    }, 100);

    // Segundo Salto (Correção Final e Destrava)
    setTimeout(() => {
       window.scrollTo({ top: posicaoDestino, behavior: 'auto' });
       
       // 2. SOLTA A TRAVA: "Pronto, pode voltar a salvar"
       // Pequeno delay extra para garantir que o evento de scroll do salto terminou
       setTimeout(() => { this.isRestoring = false; }, 100); 
       
    }, 600);
  }

  fetchQuestoes(): void {
    this.isLoading = true;
    
    // 5. SALVA O ESTADO ANTES DE BUSCAR
    this.questionService.cachedFilters = this.currentFilters;
    this.questionService.cachedPage = this.currentPage;

    const filtrosParaApi = {
      page: this.currentPage,
      size: this.pageSize,
      termo: this.currentFilters.termo || null,
      disciplinas: this.currentFilters.disciplinas || null,
      instituicoes: this.currentFilters.instituicoes || null,
      anos: this.currentFilters.anos || null,
      dificuldades: this.currentFilters.dificuldades || null, 

      apenasErros: this.currentFilters.apenasErros || false,
      comResolucao: this.currentFilters.comResolucao || false,
      comVideo: this.currentFilters.comVideo || false
    };

    this.questionService.getQuestoes(filtrosParaApi)
    .pipe(take(1))
    .subscribe({
      next: (response) => {
        this.questoes = response.content;
        this.totalElements = response.totalElements;
        this.totalPages = response.totalPages;
        this.currentPage = response.number; 
        
        // 6. SALVA A RESPOSTA NO "BAÚ"
        this.questionService.lastResponse = response;
        this.isLoading = false;

        // Ao carregar dados novos, rola para o topo (se não for restauração)
        // Se a página não for a que estava salva, rola para o topo
        if (this.currentPage !== this.questionService.cachedPage) {
           this.scroller.scrollToPosition([0, 0]);
        }
      },
      error: (err) => {
        console.error('Erro ao buscar questões:', err);
        this.isLoading = false;
      }
    });
  }

  onSearch(termo: string): void {
    const termoLimpo = termo.trim();

    this.termoBuscaBarra = termoLimpo;
    
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { termo: termoLimpo || null }, // Se vazio, remove o param da URL
      queryParamsHandling: 'merge', // Mantém outros filtros 
      replaceUrl: true // Substitui o histórico para não criar "voltar" infinito
    });
  }

  limparBusca(): void {
  this.termoBuscaBarra = null; // Limpa a variável visual
  this.onSearch(''); // Dispara a busca vazia para limpar a URL e recarregar a lista
}

  // (onFiltrosMudaram está correto)
  onFiltrosMudaram(novosFiltros: any): void {
    this.currentFilters = {
      termo: this.currentFilters.termo, // Mantém o termo de busca se houver
      ...novosFiltros 
    };
    this.currentPage = 0; // Reseta para a primeira página
    this.fetchQuestoes();
  }

  // (onPaginaMudou está correto)
  onPaginaMudou(novaPagina: number): void {
    this.currentPage = novaPagina; // O componente de paginação já manda em base 0
    this.fetchQuestoes();
  }

  abrirModalSimulado(questaoId: string) {
    const token = this.authService.getToken();
    
    if (!token) {
      this.exibirAvisoLogin();
      return;
    }

    this.questaoSelecionadaId = questaoId;
    this.exibirModalSelecao = true; // Abre o NOVO componente que criamos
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
    Swal.fire('Sucesso', 'Simulado criado! Clique em "+" novamente para adicionar a questão.', 'success');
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