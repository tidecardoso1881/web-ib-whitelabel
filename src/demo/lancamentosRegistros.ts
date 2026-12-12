import { criarLojaConta } from './lojaConta'
import type { Lancamento } from './lancamentos'

export const registros = criarLojaConta<Lancamento[]>('lancamentos', () => [])

export function registrarLancamento(conta: string, dados: NovoLancamento): Lancamento {
  const atuais = registros.ler(conta)
  if (!atuais) throw new Error('Conta da demonstração não encontrada.')
  const lancamento = { ...dados, id: dados.id ?? `l-${crypto.randomUUID()}` }
  const demais = atuais.filter((item) => item.id !== lancamento.id)
  registros.gravar(conta, [lancamento, ...demais])
  return lancamento
}

export type NovoLancamento = Omit<Lancamento, 'id'> & { id?: string }
