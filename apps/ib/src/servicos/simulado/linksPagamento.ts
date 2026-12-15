import { addDays, formatISO, parseISO } from 'date-fns'
import { z } from 'zod'
import { criarLojaConta } from '@/demo/lojaConta'
import { contaSchema } from '@ib/contratos/comum'
import {
  criarLinkSchema,
  desativarLinkSchema,
  linkPagamentoSchema,
  type LinkPagamento,
  type LinksPagamentoServico,
} from '@ib/contratos/linksPagamento'
import { armazenamentoSimulado, ErroServico } from '../http'
import { executarSimulado, exigirConta } from './comum'

const dominio = 'linksPagamento'
const chave = (conta: string) => `ib:${dominio}:${conta}`
const urlLink = (id: string) => `https://pagar.exemplo/${encodeURIComponent(id)}`
const diaBancario = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Sao_Paulo' })
const hoje = () => diaBancario.format(new Date())
const listaSchema = z.array(linkPagamentoSchema)

interface LinkSalvo {
  link: LinkPagamento
  solicitacaoId?: string
}

const loja = criarLojaConta<LinkSalvo[]>(dominio, ({ id: conta }) => {
  const dia = parseISO(hoje())
  const exemplos: [string, LinkPagamento['situacao'], number, number | undefined][] = [
    ['Aula de cerâmica', 'ativo', 20, 140],
    ['Encomenda de luminária', 'pago', 5, 185.5],
    ['Reserva de oficina', 'expirado', -3, undefined],
  ]
  return exemplos.map(([descricao, situacao, dias, valor], indice) => {
    const id = `${conta}-link-${indice + 1}`
    return {
      link: {
        id,
        descricao,
        situacao,
        validade: formatISO(addDays(dia, dias), { representation: 'date' }),
        valor,
        meios: ['pix'],
        url: urlLink(id),
      },
    }
  })
})

function ler(conta: string) {
  exigirConta(conta)
  const itens = loja.ler(conta) ?? []
  if (armazenamentoSimulado().get(chave(conta)) === null) loja.gravar(conta, itens)
  return itens
}

function situacaoAtual(link: LinkPagamento, data = hoje()): LinkPagamento {
  return link.situacao === 'ativo' && link.validade < data
    ? { ...link, situacao: 'expirado' }
    : link
}

function criar({ conta, solicitacaoId, dados }: z.infer<typeof criarLinkSchema>) {
  const itens = ler(conta)
  const existente = itens.find((item) => item.solicitacaoId === solicitacaoId)
  if (existente) return situacaoAtual(existente.link)
  if (dados.validade < hoje())
    throw new ErroServico('validacao', 'Escolha hoje ou uma data futura.')

  const id = crypto.randomUUID()
  const link: LinkPagamento = { ...dados, id, url: urlLink(id), situacao: 'ativo' }
  loja.gravar(conta, [{ link, solicitacaoId }, ...itens])
  return link
}

function desativar({ conta, id }: z.infer<typeof desativarLinkSchema>) {
  const itens = ler(conta)
  const item = itens.find(({ link }) => link.id === id)
  if (!item) throw new ErroServico('nao-encontrado', 'Link de pagamento não encontrado.')
  const link = situacaoAtual(item.link)
  if (link.situacao === 'desativado') return link
  if (link.situacao !== 'ativo')
    throw new ErroServico('validacao', 'Apenas links ativos podem ser desativados.')

  const desativado = { ...link, situacao: 'desativado' } satisfies LinkPagamento
  loja.gravar(
    conta,
    itens.map((atual) => (atual === item ? { ...atual, link: desativado } : atual)),
  )
  return desativado
}

function serializar<T>(conta: string, executar: () => Promise<T>) {
  return globalThis.navigator?.locks ? navigator.locks.request(chave(conta), executar) : executar()
}

export const linksPagamentoSimulado: LinksPagamentoServico = {
  listar: (entrada) =>
    executarSimulado(dominio, contaSchema, listaSchema, entrada, ({ conta }) => {
      const data = hoje()
      return ler(conta).map(({ link }) => situacaoAtual(link, data))
    }),
  criar: (entrada) =>
    serializar(entrada.conta, () =>
      executarSimulado(dominio, criarLinkSchema, linkPagamentoSchema, entrada, criar),
    ),
  desativar: (entrada) =>
    serializar(entrada.conta, () =>
      executarSimulado(dominio, desativarLinkSchema, linkPagamentoSchema, entrada, desativar),
    ),
}
