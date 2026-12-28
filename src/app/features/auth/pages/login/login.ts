import { Component, inject, OnDestroy } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { Subscription } from 'rxjs';
import { RouterLink } from '@angular/router';
import { Auth } from '../../../../core/services/auth';
import { BotaoGoogle } from '../../components/botao-google/botao-google';
import { Visitante, destinoAposEntrar } from '../../../../core/services/visitante';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink, BotaoGoogle],
  templateUrl: './login.html',
  styleUrls: ['./login.css'],
})
export class Login implements OnDestroy {
  private auth: Auth = inject(Auth);
  private router = inject(Router);
  private visitante = inject(Visitante);

  readonly destino = destinoAposEntrar(inject(ActivatedRoute));
  /** A pessoa veio de uma página que exige conta. */
  readonly precisaEntrar = this.destino !== '/dashboard';

  private loginSubscription?: Subscription;

  public isLoading = false;
  public errorMessage: string | null = null;
  public showPassword = false;

  public loginForm = new FormGroup({
    email: new FormControl('', [Validators.required, Validators.email]),
    password: new FormControl('', [Validators.required, Validators.minLength(3)]),
    manterConectado: new FormControl(false, { nonNullable: true }),
  });

  constructor() {
    if (this.auth.isLoggedIn()) {
      // Também roda logo após o login, quando a troca de layout recria esta página
      this.router.navigateByUrl(this.destino);
    }
  }

  public togglePasswordVisibility(): void {
    this.showPassword = !this.showPassword;
  }

  public onSubmit(): void {
    if (this.loginForm.invalid) {
      this.errorMessage = 'Por favor, preencha os campos corretamente.';
      this.loginForm.markAllAsTouched();
      return;
    }

    this.isLoading = true;
    this.errorMessage = null;

    const credentials = this.loginForm.getRawValue();

    this.loginSubscription = this.auth.login(credentials as any, (token) => this.visitante.enviar(token)).subscribe({
      next: () => {
        this.router.navigateByUrl(this.destino);
        this.isLoading = false;
      },
      error: (err: any) => {
        this.isLoading = false;
        this.errorMessage = err?.error?.message || 'E-mail ou senha inválidos.';
      },
    });
  }

  ngOnDestroy(): void {
    this.loginSubscription?.unsubscribe();
  }
}
