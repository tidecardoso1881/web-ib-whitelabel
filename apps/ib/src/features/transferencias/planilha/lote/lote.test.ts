import { describe, expect, it } from 'vitest'
import type { LinhaLote, Lote } from '@/servicos/contratos/lotes'
import { csvDoLote, somarPagamentos } from './lote'

const linha: LinhaLote = {
  numero: 1,
  nome: 'Oficina do Luar',
  documento: '11.222.333/0001-81',
  banco: '001',
  agencia: '1234',
  conta: '12345-6',
  tipo: 'TED',
  data: '2026-12-14',
  valor: 12.05,
  descricao: 'Troca de piso',
}

const lote: Lote = {
  id: 'lote-1',
  nomeArquivo: 'fornecedores.csv',
  enviadoEm: '2026-12-13T10:00:00Z',
  valorTotal: 12.05,
  situacao: 'reprovado',
  motivoReprovacao: 'Conferir "beneficiário"; solicitação de teste.',
  linhas: [{ ...linha, nome: '=Nome fictício', situacao: 'reprovado' }],
}

describe('Revisão e retorno de lotes', () => {
  it('soma os pagamentos em centavos', () => {
    expect(
      somarPagamentos([
        { ...linha, valor: 0.1 },
        { ...linha, valor: 0.2 },
      ]),
    ).toBe(0.3)
  })

  it('exporta o resultado por linha, protege fórmulas e oculta valores quando solicitado', () => {
    expect(csvDoLote(lote, false).split('\r\n')[1]).toBe(
      `"1";"'=Nome fictício";"TED";"14/12/2026";"12,05";"Reprovado";"Conferir ""beneficiário""; solicitação de teste."`,
    )
    const csvOculto = csvDoLote(lote, true)
    expect(csvOculto).toContain('"Valor oculto"')
    expect(csvOculto).not.toContain('12,05')
  })
})
