import { addDays, format } from 'date-fns'
import { z } from 'zod'
import { enfileirar, lerAprovacoes } from '@/demo/aprovacoes'
import { saldoAtual } from '@/demo/lancamentos'
import { registros, registrarLancamento } from '@/demo/lancamentosRegistros'
import { ALCADA_DEMO } from '@/demo/limites'
import {
  calcularEncargos,
  gerarCodigoConvenio,
  gerarLinhaBoleto,
  lerCodigo,
  vencimentoDarf,
} from '@/features/transferencias/pagar/comum/codigoPagamento'
import { onlyDigits } from '@/lib/cpf'
import {
  calcularDarfSchema,
  confirmarPagamentoSchema,
  consultarCodigoSchema,
  documentoPagamentoSchema,
  exemplosPagamentoSchema,
  resultadoPagamentoSchema,
  type DadosDarf,
  type DocumentoPagamento,
  type EntradaPagamento,
  type PagamentosServico,
  type ResultadoPagamento,
} from '@ib/contratos/pagamentos'
import { ErroServico, simularRede } from '../http'
import { executarSimulado, exigirConta } from './comum'
import { limitesSimulado } from './limites'

const dominio = 'pagamentos'
const dia = (data: Date) => format(data, 'yyyy-MM-dd')
const brl = (valor: number) => valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })

function documentoDoCodigo(codigo: string, hoje = new Date()): DocumentoPagamento {
  let lido
  try {
    lido = lerCodigo(codigo)
  } catch (erro) {
    throw new ErroServico('validacao', erro instanceof Error ? erro.message : 'Confira o código.')
  }
  const encargos = calcularEncargos(lido.valor, lido.vencimento, hoje)
  return {
    tipo: lido.tipo,
    linha: lido.linha,
    beneficiario: lido.beneficiario,
    documento: lido.documento,
    categoria: lido.categoria,
    vencimento: lido.vencimento,
    valor: lido.valor,
    multa: encargos.multa,
    juros: encargos.juros,
    total: encargos.total,
    vencido: encargos.diasAtraso > 0,
    diasAtraso: encargos.diasAtraso,
  }
}

function documentoDoDarf(darf: DadosDarf, hoje = new Date()): DocumentoPagamento {
  const vencimento = vencimentoDarf(darf.periodo)
  const encargos = calcularEncargos(darf.principal, vencimento, hoje)
  const cnpj = onlyDigits(darf.cnpj)
  return {
    tipo: 'darf',
    linha: '',
    beneficiario: `Receita Exemplo · DARF ${darf.receita}`,
    documento: `${cnpj.slice(0, 2)}.***.***/****-${cnpj.slice(-2)}`,
    categoria: 'DARF',
    vencimento,
    valor: darf.principal,
    multa: encargos.multa,
    juros: encargos.juros,
    total: encargos.total,
    vencido: encargos.diasAtraso > 0,
    diasAtraso: encargos.diasAtraso,
  }
}

function exemplosDe(tipo: 'boleto' | 'convenio', hoje = new Date()) {
  const em = (dias: number) => dia(addDays(hoje, dias))
  if (tipo === 'boleto') {
    return [
      {
        rotulo: 'Papelaria Aurora Exemplo · vence em 12 dias · R$ 1.480,00',
        codigo: gerarLinhaBoleto(1000, '101', em(12), 1480),
      },
      {
        rotulo: 'Clínica Bom Dia Exemplo · vence em 4 dias · R$ 389,90',
        codigo: gerarLinhaBoleto(1002, '102', em(4), 389.9),
      },
      {
        rotulo: 'Gráfica Rio Claro Exemplo · vencido há 6 dias · R$ 2.150,00',
        codigo: gerarLinhaBoleto(1003, '103', em(-6), 2150),
      },
    ]
  }
  return [
    {
      rotulo: 'Energia Exemplo S.A. · vence em 9 dias · R$ 1.126,40',
      codigo: gerarCodigoConvenio(3, em(9), 1126.4, '20261201'),
    },
    {
      rotulo: 'Água Exemplo S.A. · vence em 5 dias · R$ 318,75',
      codigo: gerarCodigoConvenio(2, em(5), 318.75, '20261202'),
    },
    {
      rotulo: 'DAS · Simples Nacional (exemplo) · vence em 14 dias · R$ 4.870,00',
      codigo: gerarCodigoConvenio(5, em(14), 4870, '20261203'),
    },
    {
      rotulo: 'Telefonia Exemplo S.A. · vencido há 3 dias · R$ 612,30',
      codigo: gerarCodigoConvenio(4, em(-3), 612.3, '20261204'),
    },
  ]
}

function buscarResultado({ conta, id }: EntradaPagamento): ResultadoPagamento | undefined {
  const pendencia = lerAprovacoes(conta).find((item) => item.id === id)
  if (pendencia) return { tipo: 'aprovacao', id: pendencia.id }
  const lancamento = registros.ler(conta)?.find((item) => item.id === id)
  if (lancamento) return { tipo: 'registrada', lancamento }
}

function descricaoDe(documento: DocumentoPagamento, pedido: EntradaPagamento) {
  if (pedido.origem.tipo === 'darf') {
    return `DARF ${pedido.origem.darf.receita} · ${pedido.origem.darf.periodo}`
  }
  return documento.tipo === 'boleto'
    ? 'Pagamento de boleto'
    : `Pagamento de ${documento.categoria ?? 'convênio'}`
}

export const pagamentosSimulado: PagamentosServico = {
  consultarCodigo: (entrada) =>
    executarSimulado(
      dominio,
      consultarCodigoSchema,
      documentoPagamentoSchema,
      entrada,
      (pedido) => {
        exigirConta(pedido.conta)
        return documentoDoCodigo(pedido.codigo)
      },
    ),
  exemplos: (entrada) =>
    executarSimulado(
      dominio,
      exemplosPagamentoSchema,
      z.array(z.object({ rotulo: z.string(), codigo: z.string() })),
      entrada,
      (pedido) => {
        exigirConta(pedido.conta)
        return exemplosDe(pedido.tipo)
      },
    ),
  calcularDarf: (entrada) =>
    executarSimulado(dominio, calcularDarfSchema, documentoPagamentoSchema, entrada, (pedido) => {
      exigirConta(pedido.conta)
      return documentoDoDarf(pedido.darf)
    }),
  async confirmar(entrada) {
    const pedido = await executarSimulado(
      dominio,
      confirmarPagamentoSchema,
      confirmarPagamentoSchema,
      entrada,
      (dados) => dados,
    )
    const { conta, id, data, agendada } = pedido
    exigirConta(conta)
    const existente = buscarResultado(pedido)
    if (existente) return existente

    const documento =
      pedido.origem.tipo === 'codigo'
        ? documentoDoCodigo(pedido.origem.codigo)
        : documentoDoDarf(pedido.origem.darf)
    const hoje = dia(new Date())
    const diaPagamento = data.slice(0, 10)
    if (agendada) {
      if (documento.vencido) {
        throw new ErroServico('validacao', 'Este documento está vencido: pague hoje.')
      }
      if (diaPagamento <= hoje || diaPagamento > documento.vencimento) {
        throw new ErroServico(
          'validacao',
          'Escolha uma data entre amanhã e o vencimento do documento.',
        )
      }
    } else if (diaPagamento !== hoje) {
      throw new ErroServico('validacao', 'Para pagar hoje, use a data de hoje.')
    }

    const limite = await limitesSimulado.verificar({
      conta,
      tipo: documento.tipo === 'boleto' ? 'Boleto' : 'Convênio',
      pessoa: 'pj',
      valor: documento.total,
    })
    const acimaDaAlcada = !limite.permitido || documento.total > ALCADA_DEMO

    return simularRede(
      () => {
        const repetido = buscarResultado(pedido)
        if (repetido) return repetido

        const lancamento = {
          data,
          canal: documento.tipo === 'boleto' ? ('Boleto' as const) : ('Convênio' as const),
          tipo: descricaoDe(documento, pedido),
          contraparte: documento.beneficiario,
          valor: -documento.total,
          origem: { modulo: dominio, id },
        }
        if (!agendada && saldoAtual(conta) < documento.total) {
          throw new ErroServico(
            'limite',
            `Saldo insuficiente: o total é ${brl(documento.total)} e o saldo da conta não cobre.`,
          )
        }
        if (acimaDaAlcada) {
          enfileirar(conta, {
            id,
            tipo: 'Boleto',
            descricao: lancamento.tipo,
            valor: documento.total,
            lancamento,
            agendada,
          })
          return resultadoPagamentoSchema.parse({ tipo: 'aprovacao', id })
        }
        const registrado = registrarLancamento(conta, {
          ...lancamento,
          id,
          status: agendada ? 'futuro' : 'efetivado',
        })
        return resultadoPagamentoSchema.parse({ tipo: 'registrada', lancamento: registrado })
      },
      { servico: dominio },
    )
  },
}
