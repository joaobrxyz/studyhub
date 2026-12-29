import { marcarFormulas } from './formulas';

describe('marcarFormulas', () => {
  it('não trata preços como fórmula', () => {
    for (const texto of ['Custa R$ 4 em A e R$ 10 em B.', '| 1 | R$ 100/t | R$ 150/t |', 'De US$ 5 a US$ 6', '(R$/tonelada) e R$ 2']) {
      expect(marcarFormulas(texto)).toBe(texto);
    }
  });

  it('marca as fórmulas, com ou sem preço por perto', () => {
    expect(marcarFormulas('O raio $R$ vale $x+1$.')).toBe('O raio {{ktx:52}} vale {{ktx:782b31}}.');
    expect(marcarFormulas('Paga R$ 10 por $x$ e R$ 5 por $R$')).toBe('Paga R$ 10 por {{ktx:78}} e R$ 5 por {{ktx:52}}');
    expect(marcarFormulas('$C = 2 \\pi R$ e área$A$')).toBe('{{ktx:43203d2032205c70692052}} e área{{ktx:41}}');
  });
});
