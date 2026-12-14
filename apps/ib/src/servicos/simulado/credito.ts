import { addDays, addMonths, format } from 'date-fns'
import { z } from 'zod'
import { lerAprovacoes } from '@/demo/aprovacoes'
import { excedeAlcada } from '@/demo/limites'
import { demoUser } from '@/demo/usuarios'
import { calcularCredito, valorLiquidoAntecipacao } from '@/features/credito/comum/calculoCredito'
import { idLancamentoAprovacao, type NovaPendencia } from '@ib/contratos/aprovacoes'
import {
  assinarCreditoSchema,
  contratarCreditoSchema,
  contratoCreditoSchema,
  listarContratosCreditoSchema,
  obterContratoCreditoSchema,
  obterSimulacaoCreditoSchema,
  recebivelCreditoSchema,
  resumoCreditoSchema,
  simularCreditoSchema,
  simulacaoCreditoSchema,
  type ContratoCredito,
  type CreditoServico,
  type OfertaCredito,
  type ProdutoCredito,
  type SimulacaoCredito,
} from '@ib/contratos/credito'
import { contaSchema } from '@ib/contratos/comum'
import { armazenamentoSimulado, ErroServico } from '../http'
import { aprovacoesSimulado } from './aprovacoes'
import { assinar, notificarMudanca } from './assinaturas'
import { executarSimulado, exigirConta } from './comum'
import { lancamentosSimulado } from './lancamentos'

const dominio = 'credito'
type Produto = Omit<OfertaCredito, 'disponivel'>
const produtos: Produto[] = [
  {
    produto: 'capital-de-giro',
    nome: 'Capital de giro',
    limite: 120_000,
    minimo: 1_000,
    taxaMensal: 0.0169,
    prazos: [6, 12, 18, 24, 36],
    carencias: [0, 30, 60],
  },
  {
    produto: 'antecipacao',
    nome: 'Antecipação de recebíveis',
    limite: 60_000,
    minimo: 500,
    taxaMensal: 0.0129,
    prazos: [1, 2, 3, 6],
    carencias: [0, 30],
  },
  {
    produto: 'hot-money',
    nome: 'Hot money',
    limite: 45_000,
    minimo: 2_000,
    taxaMensal: 0.0199,
    prazos: [1, 2, 3],
    carencias: [0],
  },
  {
    produto: 'limite-especial',
    nome: 'Limite especial / cheque empresarial',
    limite: 30_000,
    minimo: 500,
    taxaMensal: 0.0269,
    prazos: [1, 3, 6, 12],
    carencias: [0],
  },
]

const estadoSchema = z.object({
  v: z.literal(1),
  simulacoes: z.array(simulacaoCreditoSchema),
  contratos: z.array(contratoCreditoSchema),
  publicados: z.array(z.string()),
})
type Estado = z.infer<typeof estadoSchema>

function produtoPorId(id: ProdutoCredito) {
  const produto = produtos.find((item) => item.produto === id)
  if (!produto) throw new ErroServico('nao-encontrado', 'Oferta de crédito não encontrada.')
  return produto
}

function representantes(conta: string, exemplo = false): ContratoCredito['assinantes'] {
  const titular = { id: demoUser.id, nome: demoUser.nome, titular: true }
  return conta === 'atelie-verde' && !exemplo
    ? [titular]
    : [titular, { id: 'representante-financeiro', nome: 'Caio Serra de Melo', titular: false }]
}

function progresso(contrato: ContratoCredito, parcelasPagas: number): ContratoCredito {
  return {
    ...contrato,
    parcelasPagas,
    saldoDevedor: contrato.simulacao.parcelas[parcelasPagas - 1]?.saldo ?? contrato.simulacao.valor,
    proximaParcela: contrato.simulacao.parcelas[parcelasPagas],
  }
}

function exemplos(conta: string): Estado {
  const contratos = [
    { produto: produtoPorId('capital-de-giro'), valor: 18_000, prazo: 12, pagas: 4 },
    { produto: produtoPorId('antecipacao'), valor: 8_000, prazo: 6, pagas: 2 },
    { produto: produtoPorId('hot-money'), valor: 5_000, prazo: 3, pagas: 3 },
  ].map(({ produto, valor, prazo, pagas }, indice) => {
    const data = addMonths(new Date(), -pagas)
    const id = `credito-exemplo-${indice + 1}`
    return progresso(
      {
        id,
        status: pagas === prazo ? 'liquidado' : 'ativo',
        simulacao: {
          id,
          conta,
          produto: produto.produto,
          nome: produto.nome,
          valor,
          prazo,
          carencia: 0,
          ...calcularCredito({ valor, prazo, carencia: 0, taxaMensal: produto.taxaMensal, data }),
        },
        assinantes: representantes(conta).map((item) => ({
          ...item,
          assinouEm: data.toISOString(),
        })),
        criadoEm: data.toISOString(),
        parcelasPagas: 0,
        saldoDevedor: valor,
        valorLiquido: valor,
        recebiveis: [],
      },
      pagas,
    )
  })
  return { v: 1, simulacoes: [], contratos, publicados: contratos.map(({ id }) => id) }
}

function ler(conta: string): Estado {
  exigirConta(conta)
  const salvo = armazenamentoSimulado().get(`ib:credito:${conta}`)
  if (salvo) {
    try {
      const estado = estadoSchema.safeParse(JSON.parse(salvo))
      if (estado.success) return estado.data
    } catch {
      // Um registro inválido da demonstração é substituído pelo estado inicial.
    }
  }
  return exemplos(conta)
}

function gravar(conta: string, estado: Estado) {
  armazenamentoSimulado().set(`ib:credito:${conta}`, JSON.stringify(estado))
  notificarMudanca(dominio)
}

function ofertas(conta: string, estado: Estado) {
  const fator = conta === 'nova-rota' ? 2 : conta === 'atelie-verde' ? 0.6 : 1
  const emAberto = estado.contratos.filter(
    ({ status }) => status !== 'liquidado' && status !== 'reprovado',
  )
  return produtos.map((produto) => {
    const limite = produto.limite * fator
    const usado = emAberto
      .filter(({ simulacao }) => simulacao.produto === produto.produto)
      .reduce((soma, contrato) => soma + contrato.saldoDevedor, 0)
    return { ...produto, limite, disponivel: Math.round(Math.max(0, limite - usado) * 100) / 100 }
  })
}

function recebiveis(conta: string, estado: Estado) {
  const usados = new Set(
    estado.contratos
      .filter(({ status }) => status !== 'reprovado')
      .flatMap((contrato) => contrato.recebiveis),
  )
  return [
    {
      id: 'boleto-primavera',
      descricao: 'Boleto · Empório Vila Primavera',
      valor: 14_000,
      dias: 12,
    },
    { id: 'cartao-jacutinga', descricao: 'Cartão · Casa Jacutinga', valor: 27_000, dias: 19 },
    { id: 'boleto-sabia', descricao: 'Boleto · Armazém Sabiá do Campo', valor: 22_500, dias: 26 },
    { id: 'cartao-dourado', descricao: 'Cartão · Feira Rio Dourado', valor: 60_000, dias: 31 },
  ]
    .filter(({ id }) => !usados.has(id))
    .map(({ id, descricao, valor, dias }) => ({
      id,
      descricao,
      valor: valor * (conta === 'nova-rota' ? 2 : 1),
      vencimento: format(addDays(new Date(), dias), 'yyyy-MM-dd'),
    }))
}

function validarOferta(
  conta: string,
  estado: Estado,
  simulacao: Pick<SimulacaoCredito, 'produto' | 'valor' | 'prazo' | 'carencia'>,
) {
  const oferta = ofertas(conta, estado).find(({ produto }) => produto === simulacao.produto)
  if (!oferta) throw new ErroServico('nao-encontrado', 'Oferta de crédito não encontrada.')
  if (simulacao.valor < oferta.minimo || simulacao.valor > oferta.disponivel) {
    throw new ErroServico('limite', 'Informe um valor entre o mínimo e o limite disponível.')
  }
  if (!oferta.prazos.includes(simulacao.prazo) || !oferta.carencias.includes(simulacao.carencia)) {
    throw new ErroServico('validacao', 'Confira o prazo e a carência da oferta.')
  }
  return oferta
}

function buscarSimulacao(estado: Estado, id: string) {
  const simulacao =
    estado.simulacoes.find((item) => item.id === id) ??
    estado.contratos.find((item) => item.simulacao.id === id)?.simulacao
  if (!simulacao) throw new ErroServico('nao-encontrado', 'Simulação não encontrada.')
  return simulacao
}

function buscarContrato(estado: Estado, id: string) {
  const contrato = estado.contratos.find((item) => item.id === id)
  if (!contrato) throw new ErroServico('nao-encontrado', 'Contrato não encontrado.')
  return contrato
}

function lancamentoCredito(contrato: ContratoCredito) {
  return {
    data: contrato.liberadoEm ?? contrato.criadoEm,
    canal: 'Crédito' as const,
    tipo: `Liberação de crédito · ${contrato.simulacao.nome}`,
    contraparte: 'Crédito empresarial',
    valor: contrato.valorLiquido,
    origem: { modulo: dominio, id: contrato.id },
  }
}

async function publicar(conta: string, estado: Estado, contrato: ContratoCredito) {
  if (estado.publicados.includes(contrato.id)) return contrato
  const aprovadoNaFila = lerAprovacoes(conta).some(
    ({ id, status }) => id === contrato.id && status === 'aprovada',
  )
  // Aprovações usa o ID da pendência para localizar o comprovante no razão.
  const lancamentoId =
    contrato.lancamentoId ??
    (aprovadoNaFila ? idLancamentoAprovacao(contrato.id) : `entrada-${contrato.id}`)
  if (!contrato.lancamentoId) {
    await lancamentosSimulado.registrar({
      conta,
      lancamento: { ...lancamentoCredito(contrato), id: lancamentoId, status: 'efetivado' },
    })
  }
  await Promise.all(
    contrato.simulacao.parcelas.map((parcela) =>
      lancamentosSimulado.registrar({
        conta,
        lancamento: {
          id: `${contrato.id}-parcela-${parcela.numero}`,
          data: parcela.vencimento,
          canal: 'Crédito',
          tipo: `Parcela de crédito ${parcela.numero}/${contrato.simulacao.prazo}`,
          contraparte: 'Crédito empresarial',
          valor: -parcela.valor,
          status: 'futuro',
          origem: { modulo: dominio, id: contrato.id },
        },
      }),
    ),
  )
  estado.publicados.push(contrato.id)
  return { ...contrato, lancamentoId }
}

function pendenciaCredito(contrato: ContratoCredito): NovaPendencia {
  return {
    id: contrato.id,
    tipo: 'Crédito',
    descricao: `Contratação de ${contrato.simulacao.nome}`,
    valor: contrato.simulacao.valor,
    lancamento: lancamentoCredito(contrato),
  }
}

function substituir(estado: Estado, contrato: ContratoCredito) {
  estado.contratos = estado.contratos.map((item) => (item.id === contrato.id ? contrato : item))
}

async function sincronizar(conta: string, estado: Estado) {
  for (const atual of estado.contratos) {
    let contrato = atual
    if (atual.status === 'aguardando-aprovacao') {
      const decisao =
        lerAprovacoes(conta).find(({ id }) => id === atual.id) ??
        (await aprovacoesSimulado.enfileirar({ conta, pendencia: pendenciaCredito(atual) }))
      if (decisao.status === 'reprovada') contrato = { ...atual, status: 'reprovado' }
      if (decisao.status === 'aprovada') {
        contrato = iniciarAssinaturas(atual, new Date(decisao.decididaEm ?? atual.criadoEm))
      }
    }
    if (contrato.status === 'ativo') contrato = await publicar(conta, estado, contrato)
    if (contrato !== atual) {
      substituir(estado, contrato)
      gravar(conta, estado)
    }
  }
}

// A mesma conta pode receber chamadas simultâneas das telas e do razão.
const filaConta = new Map<string, Promise<unknown>>()
function serializar<T>(id: string, operacao: () => Promise<T>) {
  const conta = typeof id === 'string' ? id.trim() : ''
  const resultado = (filaConta.get(conta) ?? Promise.resolve()).catch(() => {}).then(operacao)
  filaConta.set(conta, resultado)
  return resultado.finally(() => {
    if (filaConta.get(conta) === resultado) filaConta.delete(conta)
  })
}

export { serializar as serializarCredito }

export function registrarExemploCredito(conta: string, valor: number, data: Date): NovaPendencia {
  const estado = ler(conta)
  const { produto, nome, taxaMensal } = produtoPorId('capital-de-giro')
  const prazo = 6
  const carencia = 0
  const calculo = calcularCredito({ valor, prazo, carencia, taxaMensal, data })
  const id = crypto.randomUUID()
  const contrato: ContratoCredito = {
    id: `credito-${id}`,
    status: 'aguardando-aprovacao',
    simulacao: { conta, id, produto, nome, valor, prazo, carencia, ...calculo },
    assinantes: representantes(conta, true),
    criadoEm: data.toISOString(),
    parcelasPagas: 0,
    saldoDevedor: valor,
    valorLiquido: valorLiquidoAntecipacao(valor, calculo.iof),
    recebiveis: [],
  }
  estado.contratos.unshift(contratoCreditoSchema.parse(contrato))
  gravar(conta, estado)
  return { ...pendenciaCredito(contrato), descricao: 'Exemplo de contratação de crédito' }
}

function consultar<Entrada extends { conta: string }, Saida>(
  entrada: Entrada,
  esquema: z.ZodType<Entrada>,
  saida: z.ZodType<Saida>,
  consulta: (dados: Entrada, estado: Estado) => Saida,
) {
  return serializar(entrada.conta, async () => {
    const dados = await executarSimulado(dominio, esquema, esquema, entrada, (pedido) => pedido)
    const estado = ler(dados.conta)
    await sincronizar(dados.conta, estado)
    return saida.parse(consulta(dados, estado))
  })
}

function liberar(contrato: ContratoCredito, data: Date): ContratoCredito {
  const { simulacao } = contrato
  const recalculo = calcularCredito({ ...simulacao, data })
  return {
    ...contrato,
    status: 'ativo',
    liberadoEm: data.toISOString(),
    simulacao: { ...simulacao, ...recalculo },
    proximaParcela: recalculo.parcelas[0],
  }
}

function iniciarAssinaturas(contrato: ContratoCredito, data: Date): ContratoCredito {
  const assinantes =
    contrato.assinantes.length === 1
      ? contrato.assinantes.map((item) => ({
          ...item,
          assinouEm: item.assinouEm ?? data.toISOString(),
        }))
      : contrato.assinantes
  const atualizado = { ...contrato, assinantes }
  return assinantes.every((item) => item.assinouEm)
    ? liberar(atualizado, data)
    : { ...atualizado, status: 'aguardando-assinaturas' }
}

export const creditoSimulado: CreditoServico = {
  listarOfertas: (entrada) =>
    consultar(entrada, contaSchema, resumoCreditoSchema, ({ conta }, estado) => {
      const atuais = ofertas(conta, estado)
      const limiteTotalDisponivel = atuais.reduce((soma, oferta) => soma + oferta.disponivel, 0)
      return {
        ofertas: atuais,
        limiteTotalDisponivel,
        emUso: atuais.reduce((soma, oferta) => soma + oferta.limite, 0) - limiteTotalDisponivel,
        contratosAtivos: estado.contratos.filter(({ status }) => status === 'ativo').length,
      }
    }),
  simular: (entrada) =>
    serializar(entrada.conta, () =>
      executarSimulado(dominio, simularCreditoSchema, simulacaoCreditoSchema, entrada, (dados) => {
        const estado = ler(dados.conta)
        const oferta = validarOferta(dados.conta, estado, dados)
        const valor = Math.round(dados.valor * 100) / 100
        const simulacao = {
          ...dados,
          valor,
          id: crypto.randomUUID(),
          nome: oferta.nome,
          ...calcularCredito({ ...dados, valor, taxaMensal: oferta.taxaMensal, data: new Date() }),
        }
        estado.simulacoes = [simulacao, ...estado.simulacoes].slice(0, 100)
        gravar(dados.conta, estado)
        return simulacao
      }),
    ),
  obterSimulacao: (entrada) =>
    executarSimulado(
      dominio,
      obterSimulacaoCreditoSchema,
      simulacaoCreditoSchema,
      entrada,
      ({ conta, simulacaoId }) => buscarSimulacao(ler(conta), simulacaoId),
    ),
  listarRecebiveis: (entrada) =>
    executarSimulado(dominio, contaSchema, z.array(recebivelCreditoSchema), entrada, ({ conta }) =>
      recebiveis(conta, ler(conta)),
    ),
  contratar: (entrada) =>
    serializar(entrada.conta, async () => {
      const contrato = await executarSimulado(
        dominio,
        contratarCreditoSchema,
        contratoCreditoSchema,
        entrada,
        ({ conta, simulacaoId, recebiveis: selecao = [] }) => {
          const estado = ler(conta)
          const existente = estado.contratos.find((item) => item.simulacao.id === simulacaoId)
          if (existente) return existente
          const simulacao = buscarSimulacao(estado, simulacaoId)
          validarOferta(conta, estado, simulacao)
          const ids = simulacao.produto === 'antecipacao' ? [...new Set(selecao)] : []
          if (simulacao.produto === 'antecipacao') {
            const escolhidos = recebiveis(conta, estado).filter(({ id }) => ids.includes(id))
            if (
              ids.length !== escolhidos.length ||
              escolhidos.reduce((soma, item) => soma + item.valor, 0) < simulacao.valor
            ) {
              throw new ErroServico(
                'validacao',
                'Selecione recebíveis suficientes para o valor da simulação.',
              )
            }
          }
          const data = new Date()
          const assinantes = representantes(conta)
          const aprovacao = excedeAlcada(simulacao.valor)
          const novo: ContratoCredito = {
            id: `credito-${simulacao.id}`,
            status: aprovacao ? 'aguardando-aprovacao' : 'aguardando-assinaturas',
            simulacao,
            assinantes,
            criadoEm: data.toISOString(),
            parcelasPagas: 0,
            saldoDevedor: simulacao.valor,
            valorLiquido: valorLiquidoAntecipacao(simulacao.valor, simulacao.iof),
            recebiveis: ids,
          }
          const final = aprovacao ? novo : iniciarAssinaturas(novo, data)
          estado.contratos.unshift(final)
          gravar(conta, estado)
          return final
        },
      )
      const { conta } = contrato.simulacao
      const estado = ler(conta)
      await sincronizar(conta, estado)
      return buscarContrato(estado, contrato.id)
    }),
  assinar: (entrada) =>
    serializar(entrada.conta, async () => {
      const contrato = await executarSimulado(
        dominio,
        assinarCreditoSchema,
        contratoCreditoSchema,
        entrada,
        ({ conta, contratoId, simular = false }) => {
          const estado = ler(conta)
          const atual = buscarContrato(estado, contratoId)
          if (atual.status === 'ativo') return atual
          const proximo = atual.assinantes.find((item) => !item.assinouEm)
          if (
            atual.status !== 'aguardando-assinaturas' ||
            !proximo ||
            proximo.titular === simular
          ) {
            throw new ErroServico(
              'validacao',
              'A assinatura precisa seguir a ordem dos representantes.',
            )
          }
          const data = new Date()
          const assinantes = atual.assinantes.map((item) =>
            item.id === proximo.id ? { ...item, assinouEm: data.toISOString() } : item,
          )
          const atualizado = { ...atual, assinantes }
          const final = assinantes.every((item) => item.assinouEm)
            ? liberar(atualizado, data)
            : atualizado
          substituir(estado, final)
          gravar(conta, estado)
          return final
        },
      )
      const { conta } = contrato.simulacao
      const estado = ler(conta)
      await sincronizar(conta, estado)
      return buscarContrato(estado, contrato.id)
    }),
  listarContratos: (entrada) =>
    consultar(
      entrada,
      listarContratosCreditoSchema,
      z.array(contratoCreditoSchema),
      ({ status }, estado) =>
        estado.contratos.filter(
          (item) =>
            !status ||
            (status === 'liquidados'
              ? item.status === 'liquidado'
              : item.status !== 'liquidado' && item.status !== 'reprovado'),
        ),
    ),
  obterContrato: (entrada) =>
    consultar(
      entrada,
      obterContratoCreditoSchema,
      contratoCreditoSchema,
      ({ contratoId }, estado) => buscarContrato(estado, contratoId),
    ),
}

assinar('aprovacoes', () => {
  for (const { id: conta } of demoUser.contas) {
    const estado = ler(conta)
    const decisoes = lerAprovacoes(conta)
    const mudou = estado.contratos.some(
      (contrato) =>
        contrato.status === 'aguardando-aprovacao' &&
        decisoes.some((decisao) => decisao.id === contrato.id && decisao.status !== 'pendente'),
    )
    if (mudou) {
      // Se o razão estiver indisponível, a próxima consulta de crédito tenta novamente.
      void serializar(conta, () => sincronizar(conta, ler(conta))).catch(() => {})
    }
  }
})
