import {
  idLancamentoAprovacao,
  type ItemLoteAprovacao,
  type NovaPendencia,
  type Pendencia,
} from '@/servicos/contratos/aprovacoes'
import { ErroServico } from '@/servicos/http'
import { saldoAtual, type CanalLancamento } from './lancamentos'
import { registrarLancamento, registros } from './lancamentosRegistros'
import { criarLojaConta, type ContaId } from './lojaConta'
import { lerPixSalvo, registrarDevolucao, valorDisponivelDevolucao } from './pix'
import { demoUser, findAccount, type DemoAccount } from './usuarios'

export type { Pendencia } from '@/servicos/contratos/aprovacoes'

const exemplos: [Pendencia['tipo'], string, CanalLancamento, string, number][] = [
  ['TED', 'Compra de matéria-prima', 'TED', 'Fiação Estrela do Campo', -54_600],
  ['TEF', 'Repasse entre contas', 'TEF', 'Mercado Jardim do Norte', -9_800],
  ['Boleto', 'Pagamento de fornecedor', 'Boleto', 'Gráfica Ponto de Luz', -7_420],
  ['Pix', 'Pagamento de manutenção', 'Pix', 'Oficina Vale de Cedro', -8_300],
  ['Lote', 'Pagamento da folha', 'TED', 'Equipe da Serra', -70_000],
  ['Instrução de cobrança', 'Desconto em cobrança', 'Cobrança', 'Armazém Colina Branca', -240],
  ['Troca de cedente', 'Troca de cedente do boleto', 'Cobrança', 'Papelaria Fio Dourado', 3_100],
  ['Crédito', 'Crédito para capital de giro', 'Crédito', 'Crédito empresarial', 30_000],
]

function iniciais(conta: DemoAccount): Pendencia[] {
  if (conta.id === 'atelie-verde') return []
  return exemplos.map(([tipo, descricao, canal, contraparte, valor], i) => {
    const data = new Date()
    data.setDate(data.getDate() - i)
    const criadaEm = data.toISOString()
    return {
      id: `pendencia-${i + 1}`,
      tipo,
      descricao,
      valor: Math.abs(valor),
      criadaEm,
      criadaPor: 'Rafaela Monte Claro',
      status: 'pendente',
      lancamento: { data: criadaEm, canal, tipo: descricao, contraparte, valor },
    }
  })
}

const loja = criarLojaConta('aprovacoes', iniciais)
const VAZIO: Pendencia[] = []

export const lerAprovacoes = (conta: ContaId) => loja.ler(conta) ?? VAZIO

export function enfileirar(
  conta: string,
  dados: NovaPendencia & Partial<Pick<Pendencia, 'criadaEm' | 'criadaPor'>>,
): Pendencia {
  const atuais = loja.ler(conta)
  if (!atuais) throw new Error('Conta da demonstração não encontrada.')
  const anterior = atuais.find((p) => p.id === dados.id)
  if (anterior) return anterior
  const pendencia: Pendencia = {
    ...dados,
    id: dados.id ?? `p-${crypto.randomUUID()}`,
    criadaPor: dados.criadaPor ?? demoUser.nome,
    criadaEm: dados.criadaEm ?? new Date().toISOString(),
    status: 'pendente',
  }
  loja.gravar(conta, [pendencia, ...atuais])
  return pendencia
}

const diaBancario = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Sao_Paulo' })
const dia = (data: string) => (data.length === 10 ? data : diaBancario.format(new Date(data)))
const idItemLote = (id: string, posicao: number) => `${idLancamentoAprovacao(id)}-${posicao + 1}`

function validarSaldoDosLotes(conta: string, pendencias: Pendencia[]) {
  const lotes = pendencias.filter((p) => p.itens)
  if (!lotes.length) return

  const registrados = new Set(registros.ler(conta)?.map(({ id }) => id))
  let centavos = 0
  for (const { id, itens } of lotes) {
    itens?.forEach((item, posicao) => {
      if (!registrados.has(idItemLote(id, posicao))) centavos -= Math.round(item.valor * 100)
    })
  }

  if (centavos > 0 && centavos > Math.round(saldoAtual(conta) * 100)) {
    throw new ErroServico(
      'limite',
      'Saldo insuficiente para aprovar o total dos lotes selecionados.',
    )
  }
}

function efetivarItensLote(
  conta: string,
  pedido: string,
  itens: ItemLoteAprovacao[],
  decididaEm: string,
) {
  const atuais = registros.ler(conta) ?? []
  const registrados = new Set(atuais.map(({ id }) => id))
  const dataDecisao = dia(decididaEm)
  const novos = itens.flatMap(({ data, canal, tipo, contraparte, valor, origem }, posicao) => {
    const id = idItemLote(pedido, posicao)
    if (registrados.has(id)) return []
    const futuro = data > dataDecisao
    return [
      {
        id,
        canal,
        tipo,
        contraparte,
        valor,
        data: futuro ? data : decididaEm,
        origem: origem ?? { modulo: 'aprovacoes', id: pedido },
        status: futuro ? ('futuro' as const) : ('efetivado' as const),
      },
    ]
  })
  if (novos.length) registros.gravar(conta, [...novos, ...atuais])
}

function erroDevolucao() {
  return new ErroServico(
    'limite',
    'O valor disponível para devolução mudou. Confira o recebimento no Extrato Pix.',
  )
}

function validarAprovacoes(conta: string, pendencias: Pendencia[]) {
  validarSaldoDosLotes(conta, pendencias)
  const devolucoesPorRecebimento = new Map<string, number>()
  for (const p of pendencias) {
    if (p.destinoContaId && (p.destinoContaId === conta || !findAccount(p.destinoContaId))) {
      throw new ErroServico('validacao', 'A conta de destino da transferência não está disponível.')
    }
    if (p.tipo === 'Pix' && p.lancamento.tipo === 'Pix devolvido' && !p.devolucaoPix) {
      throw new ErroServico('validacao', 'Solicite novamente a devolução pelo Extrato Pix.')
    }
    if (!p.devolucaoPix) continue
    const { recebimentoId } = p.devolucaoPix
    const jaRegistrada = lerPixSalvo(conta)?.transacoes.some(
      (transacao) =>
        transacao.id === idLancamentoAprovacao(p.id) && transacao.devolucaoDe === recebimentoId,
    )
    if (jaRegistrada) continue
    const centavos = Math.round(p.valor * 100)
    const total = (devolucoesPorRecebimento.get(recebimentoId) ?? 0) + centavos
    if (centavos <= 0 || total > Math.round(valorDisponivelDevolucao(conta, recebimentoId) * 100)) {
      throw erroDevolucao()
    }
    devolucoesPorRecebimento.set(recebimentoId, total)
  }
}

function efetivar(conta: string, p: Pendencia, decididaEm: string) {
  // O contrato publica a entrada de crédito quando conclui as assinaturas.
  if (p.tipo === 'Crédito' && p.lancamento.origem?.modulo === 'credito') return

  if (p.itens) {
    efetivarItensLote(conta, p.id, p.itens, decididaEm)
    return
  }

  const id = idLancamentoAprovacao(p.id)
  if (p.devolucaoPix) {
    const { recebimentoId, motivo } = p.devolucaoPix
    // O lançamento e o saldo são projeções da própria devolução Pix, com o mesmo ID.
    if (!registrarDevolucao(conta, recebimentoId, p.valor, motivo, id)) throw erroDevolucao()
    return
  }

  const agendada =
    p.agendada ??
    (p.tipo === 'TED' &&
      p.lancamento.origem?.modulo === 'transferencias' &&
      dia(p.lancamento.data) > dia(p.criadaEm))
  const futura = agendada && dia(p.lancamento.data) > dia(decididaEm)
  const lancamento = registrarLancamento(conta, {
    ...p.lancamento,
    id,
    data: futura ? p.lancamento.data : decididaEm,
    origem: p.lancamento.origem ?? { modulo: 'aprovacoes', id: p.id },
    status: futura ? 'futuro' : 'efetivado',
  })
  const origem = findAccount(conta)
  if (p.destinoContaId && origem) {
    registrarLancamento(p.destinoContaId, {
      ...lancamento,
      contraparte: origem.razaoSocial,
      valor: p.valor,
    })
  }
}

function decidir(
  conta: string,
  ids: readonly string[],
  status: 'aprovada' | 'reprovada',
  motivo?: string,
) {
  const selecionadas = new Set(ids)
  const decididaEm = new Date().toISOString()
  const atuais = lerAprovacoes(conta)
  const pendentes = atuais.filter((p) => p.status === 'pendente' && selecionadas.has(p.id))
  if (status === 'aprovada') {
    validarAprovacoes(conta, pendentes)
    pendentes.forEach((p) => efetivar(conta, p, decididaEm))
  }
  const decididas = pendentes.map((p) => ({
    ...p,
    status,
    decididaEm,
    decididaPor: demoUser.nome,
    motivo,
  }))
  if (decididas.length) {
    const idsDecididos = new Set(decididas.map((p) => p.id))
    loja.gravar(conta, [...decididas, ...atuais.filter((p) => !idsDecididos.has(p.id))])
  }
  return decididas
}

export const aprovar = (conta: string, ids: readonly string[]) => decidir(conta, ids, 'aprovada')
export const reprovar = (conta: string, ids: readonly string[], motivo: string) =>
  decidir(conta, ids, 'reprovada', motivo)
