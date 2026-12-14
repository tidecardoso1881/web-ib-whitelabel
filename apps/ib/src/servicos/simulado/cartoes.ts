import { z } from 'zod'
import {
  ajustarLimiteCartaoSchema,
  bloquearCartaoSchema,
  cancelarCartaoSchema,
  cartaoPorIdSchema,
  cartaoSchema,
  compraSchema,
  listaCartoesSchema,
  listarCartoesSchema,
  listarComprasSchema,
  type CartoesServico,
  type CategoriaCompra,
  type Compra,
} from '@ib/contratos/cartoes'
import { ErroServico, armazenamentoSimulado, type Armazenamento } from '../http'
import { notificarMudanca } from './assinaturas'
import { executarSimulado, exigirConta } from './comum'

const dominio = 'cartoes'
const LIMITE_TOTAL = 250_000

/** O que fica guardado: o cartão sem o gasto do mês (que sai das compras). */
const salvoSchema = cartaoSchema.omit({ gastoMes: true })
type CartaoSalvo = z.infer<typeof salvoSchema>
const estadoSchema = z.object({ v: z.literal(1), data: z.array(salvoSchema) })
const chave = (conta: string) => `ib:${dominio}:${conta}`

const cartoesIniciais: CartaoSalvo[] = [
  {
    id: 'cartao-1',
    portador: 'Marina Duarte',
    final: '4821',
    tipo: 'fisico',
    situacao: 'ativo',
    limite: 60_000,
  },
  {
    id: 'cartao-2',
    portador: 'Rafael Mendes',
    final: '7305',
    tipo: 'fisico',
    situacao: 'ativo',
    limite: 40_000,
  },
  {
    id: 'cartao-3',
    portador: 'Luciana Prado',
    final: '1192',
    tipo: 'virtual',
    situacao: 'ativo',
    limite: 25_000,
  },
  {
    id: 'cartao-4',
    portador: 'Carlos Nunes',
    final: '6648',
    tipo: 'fisico',
    situacao: 'bloqueado',
    limite: 20_000,
  },
  {
    id: 'cartao-5',
    portador: 'Helena Barros',
    final: '3017',
    tipo: 'fisico',
    situacao: 'a-caminho',
    etapa: 'enviado',
    limite: 30_000,
  },
  {
    id: 'cartao-6',
    portador: 'Paulo Teixeira',
    final: '9054',
    tipo: 'virtual',
    situacao: 'ativo',
    limite: 15_000,
  },
]

/** Estabelecimentos inventados, por categoria. */
const ESTABELECIMENTOS: Record<CategoriaCompra, string[]> = {
  Alimentação: ['Restaurante Sabor da Praça', 'Padaria Pão Nobre', 'Cantina Bella Mesa'],
  Transporte: ['Auto Posto Estrela', 'Táxi Central Fácil', 'Estacionamento Vaga Certa'],
  Viagens: ['Hotel Mirante Azul', 'Viagens Rota Livre', 'Aluguel de Carros Trilha'],
  Tecnologia: ['Loja Bit e Byte', 'Nuvem Digital Serviços', 'Assinaturas Pixel Pro'],
  Escritório: ['Papelaria Folha Branca', 'Móveis Linha Reta', 'Suprimentos Ponto Útil'],
  Serviços: ['Consultoria Norte Claro', 'Gráfica Cor Viva', 'Limpeza Brilho Total'],
}
const CATEGORIAS = Object.keys(ESTABELECIMENTOS) as CategoriaCompra[]
const VALORES = [89.9, 142.5, 310, 57.3, 1280, 420.75, 215, 760.4, 98, 1850.9, 345.6, 66.2]

const dia = (ano: number, mes: number, d: number) =>
  `${ano}-${String(mes + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`

/** Compras do mês atual e do anterior, de datas que já aconteceram. Cartão "A caminho" não compra. */
export function comprasIniciais(agora = new Date()): Compra[] {
  const ano = agora.getFullYear()
  const mes = agora.getMonth()
  const anterior = new Date(ano, mes - 1, 1)
  const diaDeHoje = agora.getDate()
  const compras: Compra[] = []
  cartoesIniciais
    .filter((c) => c.situacao !== 'a-caminho')
    .forEach((cartao, c) => {
      for (let i = 0; i < 10; i++) {
        const atual = i < 6
        const categoria = CATEGORIAS[(c + i) % CATEGORIAS.length]
        const lugares = ESTABELECIMENTOS[categoria]
        const d = atual ? ((c * 3 + i * 2) % diaDeHoje) + 1 : ((c * 5 + i * 3) % 25) + 1
        const parcelas = i % 4 === 0 ? 3 : 1
        compras.push({
          id: `compra-${cartao.id}-${i + 1}`,
          cartaoId: cartao.id,
          data: atual ? dia(ano, mes, d) : dia(anterior.getFullYear(), anterior.getMonth(), d),
          estabelecimento: lugares[(c + i) % lugares.length],
          categoria,
          valor: VALORES[(c * 2 + i) % VALORES.length],
          parcela: { atual: parcelas === 3 ? (i % 3) + 1 : 1, total: parcelas },
        })
      }
    })
  return compras.sort((a, b) => b.data.localeCompare(a.data) || a.id.localeCompare(b.id))
}

const brl = (valor: number) =>
  valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }).replace(/ /g, ' ')

const semAcento = (texto: string) => texto.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

const mesDe = (data: string) => data.slice(0, 7)
const mesAtual = (agora: Date) => mesDe(dia(agora.getFullYear(), agora.getMonth(), 1))
const mesAnterior = (agora: Date) => {
  const d = new Date(agora.getFullYear(), agora.getMonth() - 1, 1)
  return mesDe(dia(d.getFullYear(), d.getMonth(), 1))
}

const arredondar = (v: number) => Math.round(v * 100) / 100

/**
 * A soma dos limites dos cartões que não estão cancelados não passa do limite total da empresa.
 * `prefixo` abre a mensagem com o contexto (ex.: a segunda via).
 */
function conferirSomaDosLimites(cartoes: CartaoSalvo[], id: string, limite: number, prefixo = '') {
  const dosOutros = cartoes
    .filter((c) => c.id !== id && c.situacao !== 'cancelado')
    .reduce((soma, c) => soma + c.limite, 0)
  if (dosOutros + limite > LIMITE_TOTAL) {
    const cabe = Math.max(0, LIMITE_TOTAL - dosOutros)
    throw new ErroServico(
      'limite',
      `${prefixo}A soma dos limites (${brl(dosOutros + limite)}) passa do limite total da empresa (${brl(LIMITE_TOTAL)}). Neste cartão cabem até ${brl(cabe)}.`,
    )
  }
}

export function criarCartoesSimulado(adaptador?: Armazenamento): CartoesServico {
  const armazenamento = () => adaptador ?? armazenamentoSimulado()

  function ler(conta: string): CartaoSalvo[] {
    exigirConta(conta)
    const salvo = armazenamento().get(chave(conta))
    if (salvo) {
      try {
        const estado = estadoSchema.safeParse(JSON.parse(salvo))
        if (estado.success) return estado.data.data
      } catch {
        // Um valor antigo ou corrompido volta aos dados de abertura.
      }
    }
    return cartoesIniciais
  }

  function gravar(conta: string, cartoes: CartaoSalvo[]) {
    armazenamento().set(chave(conta), JSON.stringify({ v: 1, data: cartoes }))
    notificarMudanca(dominio)
  }

  const gastoDe = (id: string, agora: Date) =>
    arredondar(
      comprasIniciais(agora)
        .filter((c) => c.cartaoId === id && mesDe(c.data) === mesAtual(agora))
        .reduce((soma, c) => soma + c.valor, 0),
    )

  const comGasto = (c: CartaoSalvo, agora: Date) => ({ ...c, gastoMes: gastoDe(c.id, agora) })

  function exigir(conta: string, id: string) {
    const cartao = ler(conta).find((c) => c.id === id)
    if (!cartao) throw new ErroServico('nao-encontrado', 'Cartão não encontrado.')
    return cartao
  }

  function trocar(conta: string, id: string, mudar: (c: CartaoSalvo) => CartaoSalvo) {
    const cartoes = ler(conta)
    const novos = cartoes.map((c) => (c.id === id ? mudar(c) : c))
    gravar(conta, novos)
    return comGasto(
      novos.find((c) => c.id === id)!,
      new Date(),
    )
  }

  return {
    listar: (entrada) =>
      executarSimulado(
        dominio,
        listarCartoesSchema,
        listaCartoesSchema,
        entrada,
        ({ conta, busca, situacao }) => {
          const agora = new Date()
          const todos = ler(conta).map((c) => comGasto(c, agora))
          const termo = busca ? semAcento(busca) : ''
          const cartoes = todos.filter(
            (c) =>
              (!situacao || c.situacao === situacao) &&
              (!termo || semAcento(c.portador).includes(termo)),
          )
          const usado = arredondar(todos.reduce((s, c) => s + c.gastoMes, 0))
          const proximoMes = new Date(agora.getFullYear(), agora.getMonth() + 1, 10)
          return {
            resumo: {
              limiteTotal: LIMITE_TOTAL,
              usado,
              disponivel: Math.max(0, arredondar(LIMITE_TOTAL - usado)),
              fatura: {
                valor: usado,
                vencimento: dia(proximoMes.getFullYear(), proximoMes.getMonth(), 10),
              },
            },
            cartoes,
          }
        },
        adaptador,
      ),
    obter: (entrada) =>
      executarSimulado(
        dominio,
        cartaoPorIdSchema,
        cartaoSchema,
        entrada,
        ({ conta, id }) => comGasto(exigir(conta, id), new Date()),
        adaptador,
      ),
    compras: (entrada) =>
      executarSimulado(
        dominio,
        listarComprasSchema,
        z.array(compraSchema),
        entrada,
        ({ conta, id, periodo, categoria }) => {
          exigir(conta, id)
          const agora = new Date()
          const mes = periodo === 'atual' ? mesAtual(agora) : mesAnterior(agora)
          return comprasIniciais(agora).filter(
            (c) =>
              c.cartaoId === id &&
              mesDe(c.data) === mes &&
              (!categoria || c.categoria === categoria),
          )
        },
        adaptador,
      ),
    bloquear: (entrada) =>
      executarSimulado(
        dominio,
        bloquearCartaoSchema,
        cartaoSchema,
        entrada,
        ({ conta, id, bloquear }) => {
          const cartao = exigir(conta, id)
          const esperado = bloquear ? 'ativo' : 'bloqueado'
          if (cartao.situacao !== esperado) {
            throw new ErroServico(
              'validacao',
              bloquear
                ? 'Só um cartão ativo pode ser bloqueado.'
                : 'Só um cartão bloqueado pode ser desbloqueado.',
            )
          }
          return trocar(conta, id, (c) => ({ ...c, situacao: bloquear ? 'bloqueado' : 'ativo' }))
        },
        adaptador,
      ),
    cancelar: (entrada) =>
      executarSimulado(
        dominio,
        cancelarCartaoSchema,
        cartaoSchema,
        entrada,
        ({ conta, id, motivo }) => {
          const cartao = exigir(conta, id)
          if (cartao.situacao === 'cancelado') {
            throw new ErroServico('validacao', 'Este cartão já está cancelado.')
          }
          return trocar(conta, id, (c) => ({
            ...c,
            situacao: 'cancelado',
            etapa: undefined,
            motivoCancelamento: motivo,
          }))
        },
        adaptador,
      ),
    pedirSegundaVia: (entrada) =>
      executarSimulado(
        dominio,
        cartaoPorIdSchema,
        cartaoSchema,
        entrada,
        ({ conta, id }) => {
          const cartao = exigir(conta, id)
          if (cartao.situacao !== 'cancelado') {
            throw new ErroServico('validacao', 'A segunda via vale só para cartão cancelado.')
          }
          // O limite de um cartão cancelado não conta na soma; ao voltar, ele precisa caber de novo.
          conferirSomaDosLimites(
            ler(conta),
            id,
            cartao.limite,
            `Não dá para pedir a segunda via com o limite de ${brl(cartao.limite)}. `,
          )
          const novoFinal = String((Number(cartao.final) * 7 + 1311) % 10_000).padStart(4, '0')
          return trocar(conta, id, (c) => ({
            ...c,
            final: novoFinal,
            situacao: 'a-caminho',
            etapa: 'pedido',
            motivoCancelamento: undefined,
          }))
        },
        adaptador,
      ),
    ajustarLimite: (entrada) =>
      executarSimulado(
        dominio,
        ajustarLimiteCartaoSchema,
        cartaoSchema,
        entrada,
        ({ conta, id, limite }) => {
          const cartoes = ler(conta)
          const cartao = exigir(conta, id)
          if (cartao.situacao === 'cancelado') {
            throw new ErroServico('validacao', 'Um cartão cancelado não tem limite.')
          }
          const gasto = gastoDe(id, new Date())
          if (limite < gasto) {
            throw new ErroServico(
              'limite',
              `O limite não pode ficar abaixo do que o cartão já gastou no mês (${brl(gasto)}).`,
            )
          }
          conferirSomaDosLimites(cartoes, id, limite)
          return trocar(conta, id, (c) => ({ ...c, limite: arredondar(limite) }))
        },
        adaptador,
      ),
  }
}

export const cartoesSimulado = criarCartoesSimulado()
