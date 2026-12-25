import { Component, Input, OnChanges } from '@angular/core';

const LARGURA = 640;
const MARGEM = 16;
const PONTOS = 96;

/** Desenho da trilha: um caminho com uma parada por matéria, preenchido até onde o aluno chegou. */
@Component({
  selector: 'app-trilha-caminho',
  standalone: true,
  template: `
    <svg viewBox="0 0 640 120" aria-hidden="true" focusable="false">
      <path class="linha" [attr.d]="caminho" />
      @if (feito > 0) {
        <path class="linha percorrida" [attr.d]="percorrido" />
      }
      @for (p of pontos; track $index) {
        <circle [attr.cx]="p.x" [attr.cy]="p.y" r="7" [class.passou]="p.passou" />
      }
      <path class="bandeira" [attr.d]="bandeira" />
    </svg>
  `,
  styles: `
    :host { display: block; }
    svg { display: block; width: 100%; height: auto; overflow: visible; }
    .linha { fill: none; stroke: rgba(255, 255, 255, 0.35); stroke-width: 4; stroke-linecap: round; stroke-linejoin: round; }
    .percorrida { stroke: #fff; }
    circle { fill: var(--cor); stroke: rgba(255, 255, 255, 0.6); stroke-width: 3; }
    .passou { fill: #fff; stroke: #fff; }
    .bandeira { fill: #fff; stroke: #fff; stroke-width: 3; stroke-linejoin: round; stroke-linecap: round; }
  `
})
export class TrilhaCaminho implements OnChanges {
  @Input() paradas = 2;
  /** Parte já percorrida, de 0 a 1. */
  @Input() feito = 0;

  caminho = '';
  percorrido = '';
  bandeira = '';
  pontos: { x: number; y: number; passou: boolean }[] = [];

  ngOnChanges(): void {
    const total = Math.max(this.paradas, 2);
    this.caminho = this.tracar(1);
    this.percorrido = this.tracar(this.feito);
    this.pontos = Array.from({ length: total }, (_, i) => {
      const t = i / (total - 1);
      return { ...this.ponto(t), passou: this.feito > 0 && t <= this.feito };
    });
    const fim = this.ponto(1);
    this.bandeira = `M${fim.x} ${fim.y - 7}V${fim.y - 40}l-20 8l20 8`;
  }

  private ponto(t: number): { x: number; y: number } {
    const altura = 72 + 30 * Math.sin(t * Math.PI * 4.5 + 0.6);
    return { x: +(MARGEM + t * (LARGURA - 2 * MARGEM)).toFixed(2), y: +altura.toFixed(2) };
  }

  private tracar(ate: number): string {
    return Array.from({ length: PONTOS + 1 }, (_, i) => this.ponto((i / PONTOS) * ate))
      .map((p, i) => `${i ? 'L' : 'M'}${p.x} ${p.y}`)
      .join('');
  }
}
