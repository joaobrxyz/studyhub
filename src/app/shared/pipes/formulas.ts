import { SecurityContext } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';

// Declaração do KaTeX global
declare const katex: any;

/**
 * O sanitizador do Angular remove os estilos que o KaTeX usa para posicionar expoentes,
 * frações e raízes. Por isso a fórmula passa pelo Markdown e pelo sanitizador como uma
 * marca de texto e só é desenhada depois. O restante do HTML continua sanitizado.
 */
// Só caracteres ASCII: o sanitizador troca os outros por entidades
const MARCA = /{{ktx:([0-9a-f]*)}}/g;

/** O cifrão de "R$ 10" e "US$ 10" não abre fórmula: senão o texto entre dois preços viraria uma. */
export function marcarFormulas(texto: string): string {
  // As palavras são consumidas inteiras para só valer "R$" solto. Sem lookbehind, que o Safari antigo não aceita
  return texto.replace(/(?:R|US)\$|[A-Za-zÀ-ú\\]+|\$(.*?)\$/g,
    (trecho, formula?: string) => formula === undefined ? trecho : `{{ktx:${paraHex(formula)}}}`);
}

export function desenharFormulas(html: string): string {
  return html
    // Dentro de uma tag (o alt de uma imagem, por exemplo) não cabe HTML: fica o texto da fórmula
    .replace(/<[^>]*>/g, (tag) => tag.replace(MARCA, (_, hex) => escapar(deHex(hex))))
    .replace(MARCA, (_, hex) => desenhar(deHex(hex)));
}

export function sanitizarComFormulas(sanitizer: DomSanitizer) {
  return (html: string) => desenharFormulas(sanitizer.sanitize(SecurityContext.HTML, html) ?? '');
}

function desenhar(formula: string): string {
  // Vírgula decimal: sem as chaves, o KaTeX abre um espaço ("0, 5")
  const tex = formula.replace(/(\d),(?=\d)/g, '$1{,}');
  try {
    return katex.renderToString(tex, { throwOnError: false, displayMode: false });
  } catch {
    return escapar(`$${formula}$`);
  }
}

function paraHex(texto: string): string {
  return Array.from(new TextEncoder().encode(texto), (b) => b.toString(16).padStart(2, '0')).join('');
}

function deHex(hex: string): string {
  return new TextDecoder().decode(Uint8Array.from(hex.match(/../g) ?? [], (b) => parseInt(b, 16)));
}

function escapar(texto: string): string {
  return texto.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
