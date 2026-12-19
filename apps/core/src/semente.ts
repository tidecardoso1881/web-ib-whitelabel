import type { BoletoCore } from '@ib/contratos/core-boletos'
import type { ContaCore, LancamentoCore } from '@ib/contratos/core-contas'

export function hoje() {
  return new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Sao_Paulo' }).format(new Date())
}

export function boletosIniciais(): BoletoCore[] {
  const base = Date.parse(hoje())
  function boleto(
    conta: string,
    nossoNumero: string,
    pagador: string,
    valorCentavos: number,
    dias: number,
  ): BoletoCore {
    return {
      id: conta + '-' + nossoNumero,
      conta,
      nossoNumero,
      pagador,
      valorCentavos,
      vencimento: new Date(base + dias * 86_400_000).toISOString().slice(0, 10),
      status: 'aberto',
    }
  }
  return [
    boleto('atlas', '000101-2', 'Mercado Vale Azul', 125035, 0),
    boleto('nova-rota', '000102-0', 'Papelaria Lua Nova', 84390, 1),
    boleto('atlas', '000103-9', 'Empório das Brisas', 289900, 3),
    boleto('nova-rota', '000104-7', 'Tecidos Serra Clara', 372048, 5),
  ]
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
  return { contas, lancamentos, comprovantes: [], boletos: boletosIniciais() }
}
