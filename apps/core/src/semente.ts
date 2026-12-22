import type { z } from 'zod'
import type { BoletoCore } from '@ib/contratos/core-boletos'
import type { ContaCore, LancamentoCore } from '@ib/contratos/core-contas'
import {
  PARCEIRO_DEMO,
  completar,
  configuracaoInicial,
  estadoSchema,
  finalidadesInternas,
  novaInterna,
  type OperacaoArquivo,
} from './estado.ts'

/** Data no fuso do parceiro (R-13). Recebe o instante para os testes fixarem a hora. */
export function hoje(agora = new Date()) {
  return new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Sao_Paulo' }).format(agora)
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

/** Formato do arquivo, antes dos padrões: as contas de cliente ficam como no contrato. */
export type SementeCore = z.input<typeof estadoSchema> & { boletos: BoletoCore[] }

/**
 * Semente do parceiro `demo`: três contas de cliente, as contas internas e, para cada lançamento
 * de abertura, uma operação `abertura` com a contrapartida em `interna:demo:abertura` (3.3).
 */
export function semente(agora = new Date()): SementeCore {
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
  const data = hoje(agora)
  const efetivadaEm = agora.toISOString()
  const internas = finalidadesInternas.map((finalidade) => novaInterna(PARCEIRO_DEMO, finalidade))
  const abertura = internas.find((conta) => conta.id.endsWith(':abertura'))!
  const operacoes: OperacaoArquivo[] = []
  const lancamentos: LancamentoCore[] = []
  const contrapartidas: LancamentoCore[] = []
  for (const conta of contas) {
    // Ordem cronológica: abertura, recebimento, pagamento.
    const passos = [
      [
        'abertura',
        conta.saldo + 175_000,
        'Crédito',
        'Saldo inicial',
        'Abertura da conta',
        'Administração',
      ],
      ['m2', 345_000, 'Pix', 'Pix recebido', 'Recebimento de vendas', 'Comercial Sol Ltda.'],
      ['m1', -520_000, 'TED', 'TED enviada', 'Pagamento de insumos', 'Fornecedor Alfa Ltda.'],
    ] as const
    let acumulado = 0
    const doCliente = new Map<string, LancamentoCore>()
    for (const [sufixo, valor, canal, tipo, descricao, contraparte] of passos) {
      const operacao = conta.id + '-' + sufixo + '-op'
      operacoes.push({
        id: operacao,
        tipo: 'abertura',
        estornoDe: null,
        dataContabil: data,
        efetivadaEm,
        parceiro: PARCEIRO_DEMO,
        modulo: 'semente',
        ator: 'sistema:semente',
        canal: null,
        requisicao: 'semente',
        pedido: null,
      })
      acumulado += valor
      abertura.saldo -= valor
      doCliente.set(sufixo, {
        id: conta.id + '-' + sufixo,
        conta: conta.id,
        data,
        canal,
        tipo,
        contraparte,
        descricao,
        valor,
        status: 'efetivado',
        operacao,
        saldoApos: acumulado,
        dataContabil: data,
      })
      contrapartidas.push({
        id: conta.id + '-' + sufixo + '-contra',
        conta: abertura.id,
        data,
        canal: 'Crédito',
        tipo: 'Saldo inicial',
        contraparte: conta.titular,
        descricao,
        valor: -valor,
        status: 'efetivado',
        operacao,
        saldoApos: abertura.saldo,
        dataContabil: data,
      })
    }
    // A lista segue a ordem de sempre: m1, m2, abertura.
    lancamentos.push(doCliente.get('m1')!, doCliente.get('m2')!, doCliente.get('abertura')!)
  }
  return {
    contas,
    internas,
    lancamentos: [...lancamentos, ...contrapartidas],
    operacoes,
    boletos: boletosIniciais(),
    configuracoes: [configuracaoInicial(PARCEIRO_DEMO, agora)],
  }
}

/** Parceiros fictícios do QA independente (plano, seção 3.1). Sem empresas nem contas: o QA cria pelas APIs. */
export const PARCEIROS_QA = [
  { id: 'aurora-teste', nome: 'Aurora (teste)', situacao: 'ativo' },
  { id: 'cometa-teste', nome: 'Cometa (teste)', situacao: 'ativo' },
  { id: 'boreal-teste', nome: 'Boreal (teste)', situacao: 'suspenso' },
] as const

/**
 * Operadores do plano (3.2). Não há o que gravar: `operador:` é só o ator do cabeçalho e os
 * `vinculo:` nascem presos a uma conta, que o QA abre no J-04. Fica a lista para conferência.
 */
export const OPERADORES_QA = [
  'operador:qa-ana',
  'vinculo:qa-master-padaria',
  'vinculo:qa-oper-paulo',
  'vinculo:qa-master-oficina',
  'vinculo:qa-oper-olga',
  'vinculo:qa-oper-otto',
] as const

export type OpcoesSemente = {
  /** Inclui os parceiros do QA. Padrão: variável `CORE_SEMENTE_QA=1` (só a esteira de homologação liga). */
  massaQa?: boolean
}

/** A semente já no formato do estado (com os padrões e a `versao` das contas). */
export function estadoDaSemente(agora = new Date(), opcoes: OpcoesSemente = {}) {
  const base = semente(agora)
  if (opcoes.massaQa ?? process.env.CORE_SEMENTE_QA === '1') {
    base.parceiros = [
      { id: PARCEIRO_DEMO, nome: 'Demonstração', situacao: 'ativo' },
      ...PARCEIROS_QA,
    ]
    base.configuracoes = [
      ...(base.configuracoes ?? []),
      ...PARCEIROS_QA.map((p) => configuracaoInicial(p.id, agora)),
    ]
    base.internas = [
      ...(base.internas ?? []),
      ...PARCEIROS_QA.flatMap((p) => finalidadesInternas.map((f) => novaInterna(p.id, f))),
    ]
  }
  return completar(estadoSchema.parse(base))
}
