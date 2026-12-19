import { expect, it } from 'vitest'
import type { Lancamento } from '@ib/contratos/lancamentos'
import {
  agrupar,
  filtrar,
  totais,
  fechamentos,
  dataHora,
  relatorio,
  periodoExtenso,
} from './regras'
const pix: Lancamento = {
  id: 'a',
  data: '2026-12-01T23:50:00-03:00',
  tipo: 'Pix recebido',
  canal: 'Pix',
  contraparte: 'Ateliê Verde',
  valor: 20.15,
  status: 'efetivado',
}
const ted: Lancamento = {
  ...pix,
  id: 'b',
  tipo: 'TED enviada',
  canal: 'TED',
  valor: -10.05,
  data: '2026-11-30',
}
const itens: Lancamento[] = [
  ted,
  pix,
  { ...pix, id: 'c', valor: 0.1, data: '2026-12-02' },
  { ...ted, id: 'd', status: 'futuro' },
  { ...pix, id: 'e', status: 'cancelado' },
]
it('ordena dias sem deslocar horários e reúne meses', () => {
  expect(agrupar(itens, 'Diário').map(([d, g]) => [d, g.length])).toEqual([
    ['2026-12-02', 1],
    ['2026-12-01', 2],
    ['2026-11-30', 2],
  ])
  expect(agrupar(itens, 'Mensal').map(([d]) => d)).toEqual(['2026-12', '2026-11'])
})
it('combina direção, situação, canal e busca sem acentos', () => {
  expect(filtrar(itens, 'Recebidos', ' ATELIE ', 'Pix')).toHaveLength(2)
  expect(filtrar(itens, 'Enviados', '', 'TED')).toEqual([ted])
  expect(filtrar(itens, 'Agendados', '', '')[0].id).toBe('d')
  expect(filtrar(itens, 'Últimos', 'pix', 'TED')).toEqual([])
})
it('reconstitui saldos em centavos sem futuros e cancelados', () => {
  expect(totais(itens)).toEqual({ entradas: 20.25, saidas: 10.05 })
  expect([...fechamentos(itens, 100, 'Diário').values()]).toEqual([100, 99.9, 79.75])
  expect([...fechamentos(itens, 100, 'Mensal').values()]).toEqual([100, 79.75])
})
it('formata datas, valores e exportação oculta', () => {
  expect(dataHora(pix.data)).toBe('01/12/2026 às 23:50')
  expect(periodoExtenso('2026-12')).toBe('dezembro de 2026')
  expect(relatorio([ted], false)).toMatch(/-R\$\s10,05/)
  expect(relatorio(itens, true)).not.toMatch(/\d,\d{2}/)
})
