interface Documento {
  titulo: string;
  secoes: { titulo: string; paragrafos?: string[]; itens?: string[] }[];
}

export const EMAIL = 'contato@studyhub.com.br';
export const ATUALIZADO_EM = '28 de dezembro de 2026';
/** Quem responde pelo site. Trocar pelo nome completo ou empresa, com CPF ou CNPJ. */
const RESPONSAVEL = '[PREENCHER: nome completo ou empresa, com CPF ou CNPJ]';

export const DOCUMENTOS: Record<'termos' | 'privacidade' | 'cookies', Documento> = {
  termos: {
    titulo: 'Termos de Uso',
    secoes: [
      {
        titulo: 'O que é o StudyHub',
        paragrafos: [
          `O StudyHub é um site de estudos com questões, flashcards, simulados e trilhas, mantido por ${RESPONSAVEL}. Ao criar uma conta ou usar o site, você concorda com estes termos.`
        ]
      },
      {
        titulo: 'Sua conta',
        itens: [
          'Informe dados verdadeiros e guarde sua senha. A conta é pessoal e pode ficar aberta em até 3 aparelhos ao mesmo tempo.',
          'Se você tem menos de 18 anos, use o site com a autorização dos seus pais ou responsáveis.',
          'Você pode pedir a exclusão da conta a qualquer momento pelo e-mail de contato.'
        ]
      },
      {
        titulo: 'Conta grátis e Premium',
        itens: [
          'A conta grátis tem limites de uso, como a quantidade de flashcards por dia e de simulados automáticos por mês. Os limites aparecem no site e podem mudar.',
          'O Premium é um pagamento único que libera os recursos por 30 dias. Ele não renova sozinho: para continuar, você paga de novo.',
          'O preço é o que aparece na página do Premium na hora da compra. O pagamento é feito pelo Mercado Pago.',
          'Você pode desistir da compra em até 7 dias e receber o valor de volta, como prevê o art. 49 do Código de Defesa do Consumidor. Basta escrever para o e-mail de contato.'
        ]
      },
      {
        titulo: 'Sobre o conteúdo',
        itens: [
          'As questões vêm de provas anteriores, e o gabarito pode ter mudado com novas leis ou decisões. Flashcards e resoluções são material de apoio e podem conter erros.',
          'Antes de decidir algo com base no conteúdo, confira a fonte oficial. O material não é orientação jurídica.',
          'O StudyHub ajuda você a estudar, mas não garante aprovação em nenhuma prova.',
          'O site não tem ligação com a OAB, a FGV, o Inep ou outras bancas.'
        ]
      },
      {
        titulo: 'O que não é permitido',
        itens: [
          'Copiar em massa, vender ou republicar o conteúdo do site.',
          'Usar robôs para baixar questões ou burlar os limites do plano.',
          'Tentar acessar a conta de outra pessoa ou atrapalhar o funcionamento do site.'
        ],
        paragrafos: ['Podemos suspender contas que façam o que está nesta lista. Se houver engano, escreva para nós.']
      },
      {
        titulo: 'Funcionamento do site',
        paragrafos: [
          'O site pode ficar fora do ar para manutenção ou por falhas. Se uma falha nossa impedir o uso do Premium por um tempo relevante, você pode pedir a compensação desse período.'
        ]
      },
      {
        titulo: 'Mudanças e lei aplicável',
        paragrafos: [
          'Podemos atualizar estes termos. Mudanças importantes serão avisadas no site antes de valer.',
          'Valem as leis brasileiras. O consumidor pode propor ação na cidade onde mora.'
        ]
      }
    ]
  },
  privacidade: {
    titulo: 'Política de Privacidade',
    secoes: [
      {
        titulo: 'Quem cuida dos seus dados',
        paragrafos: [
          `O responsável pelos seus dados é ${RESPONSAVEL}. Esta política segue a Lei Geral de Proteção de Dados (Lei 13.709/2018).`
        ]
      },
      {
        titulo: 'Que dados guardamos',
        itens: [
          'Cadastro: nome, e-mail, senha (guardada de forma codificada, que não permite lê-la) e curso, se você informar.',
          'Login com Google, se você escolher: nome, e-mail e o número da sua conta Google. Não temos acesso à sua senha do Google nem aos seus arquivos, contatos ou mensagens.',
          'Aparelhos conectados: tipo de navegador e último uso, para manter seu login e limitar a 3 aparelhos.',
          'Avisos de erro: o texto que você escreve ao reportar um erro em uma questão, sem ligação com a sua conta.',
          'Estudo: questões respondidas, simulados, flashcards revisados, datas de prova e dias de estudo.',
          'Pagamento: o registro da compra do Premium. Os dados do cartão ficam só com o Mercado Pago.',
          'Uso do site: páginas visitadas, ações como criar conta ou entregar uma prova, tipo de aparelho e localização aproximada, coletados pelo Google Analytics.'
        ]
      },
      {
        titulo: 'Para que usamos',
        itens: [
          'Criar sua conta, salvar seu progresso e montar seu plano de estudo, para cumprir o serviço que você contratou.',
          'Liberar o Premium e guardar o registro do pagamento, como a lei exige.',
          'Enviar o e-mail de recuperação de senha, quando você pede.',
          'Entender como o site é usado e corrigir problemas, por interesse legítimo em melhorar o serviço.'
        ],
        paragrafos: ['Não vendemos seus dados.']
      },
      {
        titulo: 'Com quem compartilhamos',
        paragrafos: ['Usamos empresas que prestam serviço para o site funcionar. Elas podem guardar dados fora do Brasil.'],
        itens: [
          'MongoDB Atlas: banco de dados.',
          'Render: servidor do sistema.',
          'Google: hospedagem das páginas, login com Google, estatísticas de uso e envio de e-mails.',
          'Mercado Pago: pagamentos.'
        ]
      },
      {
        titulo: 'Por quanto tempo',
        paragrafos: [
          'Guardamos seus dados enquanto a conta existir. Se você pedir a exclusão, apagamos a conta e o histórico de estudo. Registros de pagamento podem ser mantidos pelo prazo que a lei exigir.'
        ]
      },
      {
        titulo: 'Seus direitos',
        paragrafos: [
          'Você pode pedir para ver, corrigir, copiar ou apagar seus dados, e se opor ao uso deles. Escreva para o e-mail de contato, e respondemos em até 15 dias. Você também pode reclamar à Autoridade Nacional de Proteção de Dados (ANPD).'
        ]
      },
      {
        titulo: 'Menores de idade',
        paragrafos: [
          'Quem tem menos de 18 anos deve usar o site com a autorização dos pais ou responsáveis. Eles podem pedir acesso aos dados ou a exclusão deles.'
        ]
      },
      {
        titulo: 'Mudanças nesta política',
        paragrafos: ['Se algo importante mudar, avisamos no site antes de valer.']
      }
    ]
  },
  cookies: {
    titulo: 'Cookies',
    secoes: [
      {
        titulo: 'O que são',
        paragrafos: ['Cookies e recursos parecidos são pequenos arquivos que o site guarda no seu navegador.']
      },
      {
        titulo: 'Necessários para o site funcionar',
        itens: [
          'Seu login, por 5 horas sem uso, ou 7 dias se você marcar "Manter conectado".',
          'O andamento de um simulado, para você continuar de onde parou.',
          'As respostas dadas antes de criar a conta, até você fechar a aba.'
        ]
      },
      {
        titulo: 'De outras empresas',
        itens: [
          'Google Analytics: mostra quantas pessoas usam o site e quais páginas visitam. Seus cookies podem durar até 2 anos.',
          'Mercado Pago: segurança nos pagamentos.',
          'Google: o botão de entrar com a conta Google, nas páginas de login e cadastro.',
          'YouTube: quando você abre uma aula ou resolução em vídeo.'
        ]
      },
      {
        titulo: 'Como recusar',
        paragrafos: [
          'Você pode apagar ou bloquear cookies nas configurações do navegador. Sem os necessários, o login não funciona. Para o Google Analytics não contar suas visitas neste navegador, abra studyhub.com.br/?medir=nao.'
        ]
      }
    ]
  }
};
