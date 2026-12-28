import { Component, Input, Output, EventEmitter, OnChanges, SimpleChanges, inject, OnInit} from '@angular/core';import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { MarkdownComponent } from 'ngx-markdown';
import { Questao, seloAnulada } from '../../../../core/models/Question';
import { RemoveImageMarkdownPipe } from '../../../../shared/pipes/remove-image-markdown-pipe';
import { KatexPipe } from '../../../../shared/pipes/katex.pipe';
import { HistoricoService } from '../../services/historico-service';
import { Auth } from '../../../../core/services/auth';
import { Medicao } from '../../../../core/services/medicao';
import { Visitante } from '../../../../core/services/visitante';
import { JanelaReporte } from '../../../reportes/janela-reporte';
import { take } from 'rxjs';
import { Router } from '@angular/router';
import { UserService } from '../../../profile/services/user-service';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-question-card',
  standalone: true,
  imports: [CommonModule, FormsModule, MarkdownComponent, KatexPipe, RemoveImageMarkdownPipe],
  templateUrl: './question-card.html',
  styleUrls: ['./question-card.css']
})
export class QuestionCard implements OnChanges, OnInit {
  private sanitizer = inject(DomSanitizer);
  private historicoService = inject(HistoricoService);
  private authService = inject(Auth);
  private visitante = inject(Visitante);
  private medicao = inject(Medicao);
  private janelaReporte = inject(JanelaReporte);

  @Input() questao!: Questao;
  @Input() mostrarResultado = false; 
  @Input() ehCorreto = false;        
  @Input() bloquearInteracao = false;
  @Input() idUnico: string = 'questao-padrao';

  // Controle se o botão aparece ou não (Padrão false para o simulado)
  @Input() exibirBotaoResponder = false;

  /** Mostra a resolução sem exigir Premium, na amostra para visitantes. */
  @Input() resolucaoLivre = false;
  
  // Input para receber a seleção vinda do pai (útil se o usuário voltar para a questão)
  @Input() alternativaSelecionada: string | null = null;


  // Avisa o pai qual alternativa foi clicada
  @Output() mudouOpcao = new EventEmitter<string>(); 

  // Evento para quando clicar no botão de dentro do card
  @Output() acaoResponder = new EventEmitter<void>();

  readonly seloAnulada = seloAnulada;
  alternativasFormatadas: any[] = [];

  exibirResolucao = false;
  videoUrl: SafeResourceUrl | null = null;
  private userService = inject(UserService);
  private router = inject(Router);

  isPremium = false;

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['questao'] && this.questao) {
      this.exibirResolucao = false;
      this.formatarAlternativas();
      this.atualizarVideoUrl();
    }
  }

  ngOnInit() {
    if (this.authService.isLoggedIn()) {
        this.userService.getUsuarioLogado()
          .pipe(take(1))
          .subscribe(user => {
            this.isPremium = user?.premium || false;
          });
      }
    }

  reportar(): void {
    this.janelaReporte.abrir(this.questao.id);
  }

  // Método para alternar a visualização da resolução
  alternarResolucao() {
    if (!this.isPremium && !this.resolucaoLivre) {
      this.abrirModalAssinatura();
      return;
    }
    this.exibirResolucao = !this.exibirResolucao;
  }

  abrirModalAssinatura() {
    Swal.fire({
      title: 'Recurso Premium',
      text: 'A resolução detalhada das questões é exclusiva para membros do StudyHub premium.',
      icon: 'info',
      showCancelButton: true,
      confirmButtonText: 'Conhecer StudyHub premium',
      cancelButtonText: 'Agora não',
      confirmButtonColor: '#f59e0b',
      cancelButtonColor: '#6c757d',
      reverseButtons: true
    }).then((result) => {
      if (result.isConfirmed) {
        this.router.navigate(['/premium']);
      }
    });
  }

  // Método para sanitizar a URL do YouTube
  private atualizarVideoUrl() {
    // Verifique o nome aqui também:
    if (this.questao.resolucaoVideoId) {
      const url = `https://www.youtube.com/embed/${this.questao.resolucaoVideoId}`;
      this.videoUrl = this.sanitizer.bypassSecurityTrustResourceUrl(url);
    } else {
      this.videoUrl = null;
    }
  }

  private formatarAlternativas() {
    this.alternativasFormatadas = this.questao.alternativas.map(alt => {
      const parts = alt.split(') ');
      return {
        letra: parts[0],
        texto: parts.slice(1).join(') ')
      };
    });
  }

  // Método chamado pelo (change) do HTML
  selecionarAlternativa(valor: string) {
    if (this.bloquearInteracao) return;
    this.alternativaSelecionada = valor;
    this.mudouOpcao.emit(valor);
  }

  // Função interna que avisa o pai que o botão foi clicado
  clicouResponder() {
    this.acaoResponder.emit();
    this.medicao.evento('questao_respondida', {
      instituicao: this.questao.instituicao, disciplina: this.questao.disciplina,
      conta: this.authService.isLoggedIn() ? 'com conta' : 'sem conta'
    });
    if (this.questao.anulada) return; // Não entra no histórico
    if (this.authService.isLoggedIn()) { 
        const acertou = this.alternativaSelecionada === this.questao.resposta;

        this.historicoService.registrarTentativa({
            questaoId: this.questao.id,
            acertou: acertou,
            topicos: this.questao.topicos || [] 
        })
        .pipe(take(1))
        .subscribe({
            next: () => console.log('✅ Histórico salvo!'),
            error: (err) => console.error('❌ Erro ao salvar:', err)
        });

    } else {
        this.visitante.guardar({
            questaoId: this.questao.id,
            acertou: this.alternativaSelecionada === this.questao.resposta,
            topicos: this.questao.topicos || []
        });
    }
  }
}