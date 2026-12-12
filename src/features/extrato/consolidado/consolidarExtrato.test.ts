import { expect, test } from 'vitest'
import type { Lancamento } from '@/servicos'
import { consolidarExtrato } from './consolidarExtrato'

function lancamento(
  id: string,
  data: string,
  valor: number,
  status: Lancamento['status'] = 'efetivado',
): Lancamento {
  return { id, data, valor, status, tipo: 'Pix', canal: 'Pix', contraparte: 'Casa Cedro' }
}

const itens = [
  lancamento('antes', '2026-10-31', 150),
  lancamento('nov', '2026-11-30', 0.1),
  lancamento('dez-1', '2026-12-01', 0.2),
  lancamento('dez-2', '2026-12-01', 0.1),
  lancamento('dez-3', '2026-12-01', -0.7),
  lancamento('agendado', '2026-12-01', -200, 'futuro'),
]
const saldos = new Map([
  ['2026-12-13', 900],
  ['2026-12-08', 300],
  ['2026-12-01', 120],
  ['2026-11-30', 130],
])
const intervalo = { de: '2026-11-01', ate: '2026-12-12' }

test('agrupa em centavos por dia e soma apenas os efetivados do recorte', () => {
  expect(consolidarExtrato(itens, saldos, { ...intervalo, unidade: 'dia' })).toEqual([
    { periodo: '2026-12-01', entradas: 0.3, saidas: 0.7, saldo: 120 },
    { periodo: '2026-11-30', entradas: 0.1, saidas: 0, saldo: 130 },
  ])
})

test('usa o saldo real do último dia movimentado do mês dentro do recorte', () => {
  expect(consolidarExtrato(itens, saldos, { ...intervalo, unidade: 'mes' })).toEqual([
    { periodo: '2026-12', entradas: 0.3, saidas: 0.7, saldo: 300 },
    { periodo: '2026-11', entradas: 0.1, saidas: 0, saldo: 130 },
  ])
})
