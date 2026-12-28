import { Component, inject, OnDestroy } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { CommonModule } from '@angular/common';
import { Subscription, catchError, of, switchMap, tap } from 'rxjs';
import { Auth } from '../../../../core/services/auth';
import { BotaoGoogle } from '../../components/botao-google/botao-google';
import { Medicao } from '../../../../core/services/medicao';
import { Visitante, destinoAposEntrar } from '../../../../core/services/visitante';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule, BotaoGoogle],
  templateUrl: './register.html',
  styleUrls: ['./register.css'],
})
export class Register implements OnDestroy {
  private authService = inject(Auth);
  private router = inject(Router);
  private visitante = inject(Visitante);
  private medicao = inject(Medicao);
  readonly destino = destinoAposEntrar(inject(ActivatedRoute));
  private registerSubscription?: Subscription;

  public isLoading = false;
  public errorMessage: string | null = null;
  public contaExiste = false;
  public showPassword = false;

  public registerForm = new FormGroup({
    name: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.minLength(3)] }),
    email: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.email] }),
    password: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.minLength(8)] }),
  });

  constructor() {
    if (this.authService.isLoggedIn()) this.router.navigateByUrl(this.destino);
  }

  public togglePasswordVisibility(): void {
    this.showPassword = !this.showPassword;
  }

  public onSubmit(): void {
    if (this.registerForm.invalid) {
      this.registerForm.markAllAsTouched();
      return;
    }

    this.isLoading = true;
    this.errorMessage = null;
    this.contaExiste = false;
    const { name, email, password } = this.registerForm.getRawValue();

    this.registerSubscription = this.authService.register({ nome: name, email, senha: password }).pipe(
      tap(() => this.medicao.evento('sign_up', { method: 'email' })),
      // Com a conta criada, uma falha ao entrar leva ao login, e não a um novo cadastro
      switchMap(() => this.authService.login({ email, password }, (token) => this.visitante.enviar(token)).pipe(
        catchError(() => of(undefined))
      ))
    ).subscribe({
      next: () => {
        if (this.authService.isLoggedIn()) this.router.navigateByUrl(this.destino);
        else this.router.navigate(['/auth/login'], { queryParamsHandling: 'preserve' });
      },
      error: (err) => {
        this.isLoading = false;
        this.contaExiste = err?.status === 409;
        if (!this.contaExiste) this.errorMessage = 'Não foi possível criar a conta. Tente de novo.';
      },
    });
  }

  ngOnDestroy(): void {
    this.registerSubscription?.unsubscribe();
  }
}
