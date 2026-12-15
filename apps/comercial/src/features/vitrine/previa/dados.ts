export const conta = {
  nome: 'Marina Duarte',
  empresa: 'Aurora Comércio Ltda.',
  agencia: '0001',
  numero: '12540-6',
  saldo: 48600,
  acesso: '13/12 às 16:42',
}
export const inicio = {
  nome: 'Marina',
  cnpj: '12.345.678/0001-90',
  entradas: 48600,
  saidas: 32400,
  cobranca: { pagos: 15400, vencidos: 2800, aVencer: 7200 },
  saldoTotal: 85310.45,
  contas: 3,
  agendadas: 4,
  valorAgendado: 5570,
  limites: { 'Pessoa jurídica': 50000, 'Pessoa física': 20000 },
  periodo: '6h às 20h59',
  aprovacoes: { 'Transferências e pagamentos': 3, 'Instrução de cobrança': 2, Crédito: 1 },
}
export const pix = {
  chaves: [
    { tipo: 'CNPJ', valor: inicio.cnpj },
    { tipo: 'E-mail', valor: 'financeiro@aurora.example' },
  ],
  contatos: [
    { nome: 'Lia Barbosa', chave: 'lia@example.com' },
    { nome: 'Oficina Horizonte', chave: 'contato@horizonte.example' },
  ],
  fluxo: [
    { dia: 'Seg', entrada: 3200, saida: 1200 },
    { dia: 'Ter', entrada: 5000, saida: 2800 },
    { dia: 'Qua', entrada: 3100, saida: 1800 },
    { dia: 'Qui', entrada: 6800, saida: 3500 },
    { dia: 'Sex', entrada: 8400, saida: 4500 },
    { dia: 'Sáb', entrada: 5800, saida: 2000 },
    { dia: 'Dom', entrada: 4100, saida: 2600 },
  ],
  resumo: [
    { label: '82 Pix recebidos', valor: 98500 },
    { label: '56 Pix enviados', valor: 52400 },
    { label: '3 Pix agendados', valor: 4300 },
  ],
  aprovacoes: 3,
  limites: Object.entries(inicio.limites).map(([label, valor]) => ({ label, valor })),
}
export const semanaTransferencias = '14/12/2026 a 20/12/2026'
export const operacoes = [
  {
    data: '18/12/2026',
    nome: 'Oficina Folha Azul',
    canal: 'TED',
    situacao: 'Agendada',
    valor: 1250,
  },
  {
    data: '16/12/2026',
    nome: 'Papelaria Sol da Mata',
    canal: 'Boleto',
    situacao: 'Aguardando aprovação',
    valor: 879.5,
  },
  {
    data: '15/12/2026',
    nome: 'Estúdio Monte Violeta',
    canal: 'TED',
    situacao: 'Realizada',
    valor: 4320,
  },
  { data: '14/12/2026', nome: 'Café Boa Serra', canal: 'TEF', situacao: 'Realizada', valor: 695.2 },
]
export const duvidas = [
  {
    grupo: 'Pix',
    itens: [
      [
        'Qual é o limite do Pix à noite?',
        'Consulte o valor disponível para o período noturno em Limites, na opção Pix.',
      ],
      [
        'Onde encontro minhas chaves?',
        'Abra Pix e selecione Minhas chaves para consultar os dados cadastrados.',
      ],
      [
        'Como receber por QR Code?',
        'Em Pix, escolha Receber Pix e informe a chave para a cobrança.',
      ],
    ],
  },
  {
    grupo: 'Transferências e pagamentos',
    itens: [
      ['Como consultar uma TED?', 'Confira a operação no extrato da conta de origem.'],
      [
        'Onde encontro um comprovante?',
        'No Extrato, selecione o lançamento para abrir os detalhes e o comprovante.',
      ],
    ],
  },
  {
    grupo: 'Acesso e segurança',
    itens: [
      ['Como recuperar minha senha?', 'Na tela de acesso, escolha Esqueci minha senha.'],
      ['Como consultar o token?', 'Abra o aplicativo e escolha Token.'],
    ],
  },
]
export const atendimento = '4000-0000 · 0800 000 0000'

export const credito = {
  limiteTotalDisponivel: 180000,
  emUso: 20000,
  contratosAtivos: 2,
  ofertas: [
    {
      produto: 'capital-de-giro' as const,
      nome: 'Capital de giro',
      limite: 100000,
      prazos: [36],
      taxa: '1,39% a.m.',
    },
    {
      produto: 'antecipacao' as const,
      nome: 'Antecipação de recebíveis',
      limite: 50000,
      prazos: [12],
      taxa: '1,19% a.m.',
    },
    {
      produto: 'hot-money' as const,
      nome: 'Hot money',
      limite: 30000,
      prazos: [3],
      taxa: '1,89% a.m.',
    },
    {
      produto: 'limite-especial' as const,
      nome: 'Limite especial',
      limite: 20000,
      prazos: [6],
      taxa: '2,49% a.m.',
    },
  ],
}
