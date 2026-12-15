import type { ContaCore, LancamentoCore } from '../../../packages/contratos/src/core-contas.ts'

export function hoje() {
  return new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Sao_Paulo' }).format(new Date())
}

export function semente() {
  const contas: ContaCore[] = [
    {
      id: 'atlas',
      agencia: '0001',
      numero: '12345-6',
      titular: 'Atlas Comércio de Alimentos Ltda',
      saldo: 24_893_015,
    },
    {
      id: 'nova-rota',
      agencia: '0001',
      numero: '23456-7',
      titular: 'Nova Rota Logística S.A.',
      saldo: 108_241_790,
    },
    {
      id: 'atelie-verde',
      agencia: '0001',
      numero: '34567-8',
      titular: 'Ateliê Verde Design ME',
      saldo: 1_820_460,
    },
  ]
  const data = hoje()
  const lancamentos: LancamentoCore[] = contas.flatMap<LancamentoCore>(({ id, saldo }) => [
    {
      id: id + '-m1',
      conta: id,
      data,
      canal: 'TED',
      tipo: 'TED enviada',
      contraparte: 'Fornecedor Alfa Ltda.',
      descricao: 'Pagamento de insumos',
      valor: -520_000,
      status: 'efetivado',
    },
    {
      id: id + '-m2',
      conta: id,
      data,
      canal: 'Pix',
      tipo: 'Pix recebido',
      contraparte: 'Comercial Sol Ltda.',
      descricao: 'Recebimento de vendas',
      valor: 345_000,
      status: 'efetivado',
    },
    {
      id: id + '-abertura',
      conta: id,
      data,
      canal: 'Crédito',
      tipo: 'Saldo inicial',
      contraparte: 'Administração',
      descricao: 'Abertura da conta',
      valor: saldo + 175_000,
      status: 'efetivado',
    },
  ])
  return { contas, lancamentos, comprovantes: [] }
}
