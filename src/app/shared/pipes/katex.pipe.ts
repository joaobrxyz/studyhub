import { Pipe, PipeTransform } from '@angular/core';
import { marcarFormulas } from './formulas';

/** Marca as fórmulas entre $...$. Quem desenha é o sanitizador do Markdown, em app.config.ts. */
@Pipe({
  name: 'katex',
  standalone: true
})
export class KatexPipe implements PipeTransform {
  transform(value: string): string {
    return value ? marcarFormulas(value) : '';
  }
}
