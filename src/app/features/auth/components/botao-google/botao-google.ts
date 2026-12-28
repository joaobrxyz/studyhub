import { HttpErrorResponse } from '@angular/common/http';
import { AfterViewInit, Component, ElementRef, Input, NgZone, ViewChild, inject } from '@angular/core';
import { Router } from '@angular/router';
import Swal from 'sweetalert2';
import { Auth, LoginGoogle } from '../../../../core/services/auth';
import { Medicao } from '../../../../core/services/medicao';
import { Visitante } from '../../../../core/services/visitante';
import { environment } from '../../../../../environments/environment.prod';

declare const google: any;
const SCRIPT = 'https://accounts.google.com/gsi/client';

/** Botão "Continuar com o Google". Some se o Google não carregar; o formulário continua valendo. */
@Component({
  selector: 'app-botao-google',
  standalone: true,
  template: `
    @if (disponivel) {
      <div class="ou" [hidden]="!carregou"><span>ou</span></div>
      <div #botao class="botao"></div>
      @if (erro) { <p class="text-danger text-center small mt-2 mb-0" role="alert">{{ erro }}</p> }
    }
  `,
  styles: `
    .ou { display: flex; align-items: center; gap: 0.75rem; margin: 1.25rem 0; color: #64748b; }
    .ou::before, .ou::after { content: ''; flex: 1; border-top: 1px solid #e2e8f0; }
    .ou[hidden] { display: none; }
    .botao { display: flex; justify-content: center; color-scheme: light; }
  `
})
export class BotaoGoogle implements AfterViewInit {
  private auth = inject(Auth);
  private medicao = inject(Medicao);
  private router = inject(Router);
  private visitante = inject(Visitante);
  private zona = inject(NgZone);

  @Input() destino = '/dashboard';
  @Input() manterConectado = false;
  @ViewChild('botao') private botao?: ElementRef<HTMLElement>;

  readonly disponivel = !!environment.googleClientId;
  carregou = false;
  erro = '';

  async ngAfterViewInit(): Promise<void> {
    if (!this.botao) return;
    try {
      await carregarScript();
    } catch {
      return;
    }
    google.accounts.id.initialize({
      client_id: environment.googleClientId,
      callback: (r: { credential: string }) => this.zona.run(() => this.entrar({ credencial: r.credential }))
    });
    google.accounts.id.renderButton(this.botao.nativeElement, {
      text: 'continue_with', shape: 'pill', size: 'large', locale: 'pt-BR',
      width: Math.min(400, this.botao.nativeElement.offsetWidth)
    });
    this.zona.run(() => (this.carregou = true));
  }

  private entrar(pedido: Omit<LoginGoogle, 'manterConectado'>): void {
    this.erro = '';
    this.auth.loginGoogle({ ...pedido, manterConectado: this.manterConectado }, (token) => this.visitante.enviar(token)).subscribe({
      next: ({ contaNova }) => {
        this.medicao.evento(contaNova ? 'sign_up' : 'login', { method: 'google' });
        this.router.navigateByUrl(this.destino);
      },
      error: (e: HttpErrorResponse) => {
        if (e.status === 409) this.ligarContas(pedido.credencial);
        else if (pedido.senha) this.ligarContas(pedido.credencial, 'Senha incorreta. Tente de novo.');
        else this.erro = 'Não foi possível entrar com o Google. Tente de novo.';
      }
    });
  }

  /** O e-mail já tem conta com senha. Sem conferir, alguém poderia ter criado a conta antes do dono do e-mail. */
  private async ligarContas(credencial: string, aviso?: string): Promise<void> {
    const r = await Swal.fire({
      title: 'Você já tem uma conta',
      text: aviso ?? 'Digite a senha do StudyHub para ligar a conta ao Google. É só desta vez.',
      input: 'password',
      inputLabel: 'Senha do StudyHub',
      inputAttributes: { autocomplete: 'current-password' },
      inputValidator: (v) => (v ? null : 'Digite a senha.'),
      showCloseButton: true,
      showDenyButton: true,
      confirmButtonText: 'Ligar ao Google',
      denyButtonText: 'Não lembro a senha',
      confirmButtonColor: '#0d6efd',
      denyButtonColor: '#6c757d',
      reverseButtons: true
    });
    if (r.isConfirmed) return this.entrar({ credencial, senha: r.value });
    if (!r.isDenied) return;

    const apagar = await Swal.fire({
      title: 'Entrar só com o Google?',
      text: 'A senha antiga deixa de valer e a conta sai dos outros aparelhos. Seus estudos continuam salvos.',
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: 'Entrar com o Google',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#0d6efd',
      reverseButtons: true
    });
    if (apagar.isConfirmed) this.entrar({ credencial, apagarSenha: true });
  }
}

let script: Promise<void> | undefined;

function carregarScript(): Promise<void> {
  script ??= new Promise<void>((ok, falhou) => {
    const s = document.createElement('script');
    s.src = SCRIPT;
    s.async = true;
    s.onload = () => ok();
    s.onerror = () => {
      script = undefined;
      falhou(new Error('Google não carregou'));
    };
    document.head.appendChild(s);
  });
  return script;
}
