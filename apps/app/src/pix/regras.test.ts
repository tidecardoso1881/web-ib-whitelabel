import { expect, it } from 'vitest'
import type { Lancamento } from '@ib/contratos/lancamentos'
import { chavePix, valorPix, fluxo, deslocar, dataPagamento } from './regras'
it.each([
  'pix@example.com',
  '11.222.333/0001-81',
  '529.982.247-25',
  '+55 11 90000-0000',
  'a1234567-0000-4000-8000-000000000001',
])('aceita a chave %s', (v) => expect(chavePix.safeParse(v).success).toBe(true))
it.each(['', '11111111111', 'pix@', '11.222.333/0001-80', '123'])('recusa a chave %s', (v) =>
  expect(chavePix.safeParse(v).success).toBe(false),
)
it('valida valor e data até o vencimento', () => {
  expect(valorPix.parse('12,35')).toBe(12.35)
  for (const v of ['0', '-1', '1,005', '1e5']) expect(valorPix.safeParse(v).success).toBe(false)
  const data = (v: string) => dataPagamento(v, '2028-02-28', '2028-03-01')
  expect(data('29/02/2028')).toBe('2028-02-29')
  expect(data('01/03/2028')).toBe('2028-03-01')
  for (const d of ['27/02/2028', '30/02/2028', '02/03/2028']) expect(data(d)).toBeNull()
})
it.each([7, 15, 30, 60])('soma em centavos os Pix efetivados nos últimos %i dias', (periodo) => {
  const fim = '2026-01-03'
  const item: Lancamento = {
    data: fim,
    id: '1',
    contraparte: 'Atlas',
    status: 'efetivado',
    tipo: 'Pix recebido',
    canal: 'Pix',
    valor: 0.1,
  }
  const f = fluxo(
    [
      item,
      { ...item, data: deslocar(fim, 1 - periodo), valor: 0.2 },
      { ...item, valor: -0.09 },
      { ...item, canal: 'TED' },
      { ...item, status: 'cancelado' },
      { ...item, status: 'futuro' },
      { ...item, data: deslocar(fim, -periodo) },
      { ...item, data: deslocar(fim, 1) },
    ],
    periodo,
    fim,
  )
  expect(f.dias).toHaveLength(periodo)
  expect(f.dias[0].entrada).toBe(20)
  expect(f).toMatchObject({ entradas: 0.3, saidas: 0.09, saldo: 0.21, recebidos: 2, enviados: 1 })
})
