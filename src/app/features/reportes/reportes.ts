import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { RouterModule } from '@angular/router';
import { MOTIVOS, Reporte, ReporteService } from './reporte-service';

/** Lista dos avisos de erro, só para o administrador. A API recusa as outras contas. */
@Component({
  selector: 'app-reportes',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './reportes.html',
  styleUrls: ['../trilhas/trilhas.css', './reportes.css']
})
export class Reportes implements OnInit {
  private service = inject(ReporteService);

  readonly MOTIVOS = MOTIVOS;
  reportes?: Reporte[];
  erro: 'acesso' | 'falha' | null = null;
  resolvendo = new Set<string>();

  ngOnInit(): void {
    this.carregar();
  }

  carregar(): void {
    this.erro = null;
    this.service.getAbertos().subscribe({
      next: (lista) => (this.reportes = lista),
      error: (e) => (this.erro = e.status === 403 ? 'acesso' : 'falha')
    });
  }

  resolver(reporte: Reporte): void {
    this.resolvendo.add(reporte.id);
    this.service.resolver(reporte.id).subscribe({
      next: () => (this.reportes = this.reportes!.filter((r) => r !== reporte)),
      error: () => {
        this.resolvendo.delete(reporte.id);
        this.erro = 'falha';
      }
    });
  }
}
