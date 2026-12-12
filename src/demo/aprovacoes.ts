import type { CanalLancamento, Lancamento } from './lancamentos'
import { registrarLancamento } from './lancamentosRegistros'
import { criarLojaConta, type ContaId } from './lojaConta'
import { demoUser, type DemoAccount } from './usuarios'

export interface Pendencia {
  id: string
  tipo:
    | 'TED'
    | 'TEF'
    | 'Boleto'
    | 'Pix'
    | 'Lote'
    | 'Instrução de cobrança'
    | 'Troca de cedente'
    | 'Crédito'
  descricao: string
  valor: number
  criadaEm: string
  criadaPor: string
  status: 'pendente' | 'aprovada' | 'reprovada'
  decididaPor?: string
  decididaEm?: string
  motivo?: string
  lancamento: Omit<Lancamento, 'id' | 'status'>
}

export type NovaPendencia = Pick<Pendencia, 'tipo' | 'descricao' | 'valor' | 'lancamento'> &
  Partial<Pick<Pendencia, 'id' | 'criadaEm' | 'criadaPor'>>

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
export const useAprovacoes = (conta: ContaId) => loja.useDados(conta) ?? VAZIO

export function enfileirar(conta: string, dados: NovaPendencia): Pendencia {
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

function decidir(
  conta: string,
  ids: readonly string[],
  status: 'aprovada' | 'reprovada',
  motivo?: string,
) {
  const selecionadas = new Set(ids)
  const decididaEm = new Date().toISOString()
  const atuais = lerAprovacoes(conta)
  const decididas: Pendencia[] = []
  const proximas = atuais.map((p) => {
    if (p.status !== 'pendente' || !selecionadas.has(p.id)) return p
    if (status === 'aprovada') {
      registrarLancamento(conta, {
        ...p.lancamento,
        id: `aprovacao-${p.id}`,
        data: decididaEm,
        origem: p.lancamento.origem ?? { modulo: 'aprovacoes', id: p.id },
        status: 'efetivado',
      })
    }
    const decidida = { ...p, status, decididaEm, decididaPor: demoUser.nome, motivo }
    decididas.push(decidida)
    return decidida
  })
  if (decididas.length) loja.gravar(conta, proximas)
  return decididas
}

export const aprovar = (conta: string, ids: readonly string[]) => decidir(conta, ids, 'aprovada')
export const reprovar = (conta: string, ids: readonly string[], motivo: string) =>
  decidir(conta, ids, 'reprovada', motivo)
