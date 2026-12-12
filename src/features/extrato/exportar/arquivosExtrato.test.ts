import { describe, expect, it } from 'vitest'
import type { Lancamento } from '@/servicos'
import { montarCsvExtrato, nomeDoExtrato } from './arquivosExtrato'

const lancamento: Lancamento = {
  id: 'a1',
  data: '2026-06-16',
  canal: 'Pix',
  tipo: 'Pix agendado',
  contraparte: 'Café do Cedro; "Loja 2"',
  valor: -425.9,
  status: 'futuro',
}

describe('arquivos do extrato', () => {
  it('monta CSV com BOM, separador brasileiro, vírgula decimal e aspas escapadas', () => {
    const csv = montarCsvExtrato([lancamento], false)
    expect(csv).toBe(
      '\uFEFFData;Hora;Canal;Descrição;Contraparte;Situação;Valor (R$)\r\n' +
        '16/06/2026;;Pix;Pix agendado;"Café do Cedro; ""Loja 2""";Agendado;-425,90\r\n',
    )
  })

  it('protege textos interpretáveis como fórmulas e oculta valores quando solicitado', () => {
    const csv = montarCsvExtrato([{ ...lancamento, tipo: '=1+1', contraparte: '   +1;2' }], true)
    expect(csv).toContain(`;'=1+1;"'   +1;2";Agendado;Oculto\r\n`)
    expect(csv).not.toContain('425,90')
  })

  it('inclui o identificador da conta e as duas datas no nome do arquivo', () => {
    expect(
      nomeDoExtrato({
        conta: 'atlas',
        de: '2026-06-01',
        ate: '2026-06-16',
        itens: [],
        ocultarValores: false,
      }),
    ).toBe('extrato-atlas-2026-06-01-2026-06-16')
  })
})
