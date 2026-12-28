import { Component, signal } from '@angular/core';
import { Layout } from './layout/layout';
import { Auth } from './core/services/auth';
import { inject } from '@angular/core';
import { Medicao } from './core/services/medicao';

@Component({
  selector: 'app-root',
  imports: [Layout],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App {
  protected readonly title = signal('studyhub');
  private authService = inject(Auth);

  constructor() {
    inject(Medicao).iniciar();
  }

  ngOnInit() {
    // Ao abrir o site (ou dar F5), ele calcula quanto tempo falta e arma a bomba relógio
    this.authService.verificarEAgendarLogout();
  }
}


