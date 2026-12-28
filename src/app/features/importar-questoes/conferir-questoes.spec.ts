import { conferirQuestoes } from './conferir-questoes';

const questao = (mudancas = {}) => ({
  id: 'a'.repeat(24), enunciado: 'Pergunta', resposta: '1', alternativas: ['A) Sim', 'B) Não'],
  disciplina: 'Redes', dificuldade: 'FACIL', ...mudancas
});
const erros = (...lista: unknown[]) => conferirQuestoes(JSON.stringify(lista)).erros;

describe('conferirQuestoes', () => {
  it('aceita uma questão completa', () => expect(erros(questao())).toEqual([]));

  it('recusa arquivo que não é uma lista', () => {
    expect(conferirQuestoes('{').erros.length).toBe(1);
    expect(conferirQuestoes('{}').erros.length).toBe(1);
    expect(conferirQuestoes('[]').erros.length).toBe(1);
  });

  it('aponta a questão e o problema', () => {
    expect(erros(questao(), questao({ id: 'b'.repeat(24), resposta: '2' })))
      .toEqual(['Questão 2: a resposta não aponta para uma alternativa.']);
    expect(erros(questao({ id: undefined, enunciado: ' ', dificuldade: 'Fácil' })).length).toBe(1);
  });

  it('aponta id repetido', () => expect(erros(questao(), questao())).toEqual(['Questão 2: o id se repete no arquivo.']));
});
