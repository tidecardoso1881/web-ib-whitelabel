import { expect, it } from 'vitest'
import type { Pendencia } from '@/servicos/contratos/aprovacoes'
import { filtrarHistorico } from './historico'

const base: Pendencia = {
  id: 'aprovada',
  tipo: 'TED',
  descricao: 'Compra de matéria-prima',
  valor: 800,
  criadaEm: '2026-12-01T15:00:00Z',
  criadaPor: 'Rafaela Monte Claro',
  status: 'aprovada',
  decididaEm: '2026-12-12T14:30:00Z',
  lancamento: {
    data: '2026-12-01T15:00:00Z',
    canal: 'TED',
    tipo: 'Compra',
    contraparte: 'Fiação Estrela do Campo',
    valor: -800,
  },
}

it('ordena decisões pelo instante real e preserva decisões antigas sem data no fim', () => {
  const itens: Pendencia[] = [
    base,
    { ...base, id: 'mais-recente', status: 'reprovada', decididaEm: '2026-12-12T12:00:00-03:00' },
    { ...base, id: 'antiga', decididaEm: undefined },
    { ...base, id: 'pendente', status: 'pendente' },
  ]
  expect(filtrarHistorico(itens, { decisao: 'todas' }).map((item) => item.id)).toEqual([
    'mais-recente',
    'aprovada',
    'antiga',
  ])
})

it('inclui os extremos do período e filtra pela data da decisão', () => {
  const dia = new Date(2026, 11, 12)
  const fimDoDia = new Date(2026, 11, 12, 23, 59, 59, 999)
  const itens: Pendencia[] = [
    { ...base, id: 'inicio', decididaEm: dia.toISOString() },
    { ...base, id: 'fim', decididaEm: fimDoDia.toISOString() },
    { ...base, id: 'dia-seguinte', decididaEm: new Date(2026, 11, 13).toISOString() },
    { ...base, id: 'reprovada', status: 'reprovada', decididaEm: dia.toISOString() },
    { ...base, id: 'antiga', decididaEm: undefined },
  ]
  expect(
    filtrarHistorico(itens, { decisao: 'aprovada', inicio: dia, fim: dia }).map((item) => item.id),
  ).toEqual(['fim', 'inicio'])
})
