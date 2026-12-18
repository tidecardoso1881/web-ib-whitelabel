import { expect, it } from 'vitest'
import type { Lancamento } from '@ib/contratos/lancamentos'
import {
  chavePix,
  valorPix,
  fluxo,
  deslocar,
  dataPagamento,
  picoFluxo,
  pontosSerie,
  trecho,
  trechos,
  marcasEixo,
  posicaoRotulo,
  tracos,
  resumoFluxo,
} from './regras'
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
const pix = (valor: number, data: string): Lancamento => ({
  data,
  id: String(valor) + data,
  contraparte: 'Atlas',
  status: 'efetivado',
  tipo: 'Pix recebido',
  canal: 'Pix',
  valor,
})
it('escala os valores: zero na base, o pico no topo e dias igualmente espaçados', () => {
  expect(pontosSerie([0, 50, 100], 200, 100, 100)).toEqual([
    { x: 0, y: 100 },
    { x: 100, y: 50 },
    { x: 200, y: 0 },
  ])
  expect(pontosSerie([0, 100], 200, 100, 100, 10)).toEqual([
    { x: 0, y: 90 },
    { x: 200, y: 10 },
  ])
  const f = fluxo([pix(40, '2026-01-07'), pix(-100, '2026-01-06')], 7, '2026-01-07')
  const pico = picoFluxo(f.dias)
  expect(pico).toBe(10000)
  const entradas = pontosSerie(
    f.dias.map((d) => d.entrada),
    300,
    100,
    pico,
  )
  expect(entradas).toHaveLength(7)
  expect(entradas[6]).toEqual({ x: 300, y: 60 })
})
it('calcula centro, distância e ângulo de um trecho', () => {
  const descida = trecho({ x: 0, y: 100 }, { x: 100, y: 50 })
  expect(descida.x).toBe(50)
  expect(descida.y).toBe(75)
  expect(descida.comprimento).toBeCloseTo(111.8034, 3)
  expect(descida.angulo).toBeCloseTo(-0.46365, 4)
  const triangulo = trecho({ x: 0, y: 0 }, { x: 3, y: 4 })
  expect(triangulo.comprimento).toBe(5)
  expect(triangulo.angulo).toBeCloseTo(0.9273, 4)
  expect(trecho({ x: 0, y: 10 }, { x: 40, y: 10 })).toMatchObject({ comprimento: 40, angulo: 0 })
  expect(trecho({ x: 5, y: 0 }, { x: 5, y: 30 }).angulo).toBeCloseTo(Math.PI / 2, 10)
  const tres = [
    { x: 0, y: 0 },
    { x: 3, y: 4 },
    { x: 6, y: 8 },
  ]
  expect(trechos(tres)).toHaveLength(2)
  expect(trechos(tres.slice(0, 1))).toEqual([])
})
it('período sem movimento deixa as linhas na base e os totais em zero', () => {
  const f = fluxo([], 7, '2026-01-07')
  expect(f).toMatchObject({ entradas: 0, saidas: 0, saldo: 0 })
  expect(picoFluxo(f.dias)).toBe(1)
  for (const serie of [f.dias.map((d) => d.entrada), f.dias.map((d) => d.saida)]) {
    const pontos = pontosSerie(serie, 300, 100, picoFluxo(f.dias), 4)
    expect(pontos.map((p) => p.y)).toEqual(Array(7).fill(96))
    for (const t of trechos(pontos)) expect(t).toMatchObject({ comprimento: 50, angulo: 0 })
  }
  expect(resumoFluxo(f)).toBe(
    'Fluxo de caixa Pix. Últimos 7 dias, de 01/01/2026 a 07/01/2026. ' +
      'Entradas totais R$ 0,00. Saídas totais R$ 0,00. Nenhum Pix efetivado no período.',
  )
})
it('resume o gráfico em texto, com período e totais', () => {
  const f = fluxo([pix(1234.5, '2026-01-07'), pix(-10, '2026-01-05')], 7, '2026-01-07')
  expect(resumoFluxo(f)).toBe(
    'Fluxo de caixa Pix. Últimos 7 dias, de 01/01/2026 a 07/01/2026. ' +
      'Entradas totais R$ 1.234,50. Saídas totais R$ 10,00.',
  )
})
it.each([7, 15, 30, 60])(
  'escolhe até 7 dias para o eixo, do primeiro ao último, em %i dias',
  (n) => {
    const marcas = marcasEixo(n, 300, 44)
    expect(marcas).toHaveLength(7)
    expect(marcas[0]).toBe(0)
    expect(marcas[6]).toBe(n - 1)
    expect(new Set(marcas).size).toBe(7)
    expect([...marcas].sort((a, b) => a - b)).toEqual(marcas)
  },
)
it('mostra todos os dias de 7 dias e menos marcas quando os rótulos não cabem', () => {
  expect(marcasEixo(7, 300, 44)).toEqual([0, 1, 2, 3, 4, 5, 6])
  expect(marcasEixo(15, 300, 44)).toEqual([0, 2, 5, 7, 9, 12, 14])
  expect(marcasEixo(30, 100, 44)).toEqual([0, 15, 29])
  expect(marcasEixo(7, 20, 44)).toEqual([0, 6])
  expect(marcasEixo(1, 300, 44)).toEqual([0])
  expect(marcasEixo(0, 300, 44)).toEqual([])
})
it('mantém o rótulo da data dentro do gráfico', () => {
  expect(posicaoRotulo(0, 300, 44)).toBe(0)
  expect(posicaoRotulo(150, 300, 44)).toBe(128)
  expect(posicaoRotulo(300, 300, 44)).toBe(256)
  expect(posicaoRotulo(10, 30, 44)).toBe(0)
})
it('divide a linha vertical em traços que não passam da altura', () => {
  expect(tracos(20, 4, 4)).toEqual([
    { topo: 0, altura: 4 },
    { topo: 8, altura: 4 },
    { topo: 16, altura: 4 },
  ])
  expect(tracos(18, 4, 4).at(-1)).toEqual({ topo: 16, altura: 2 })
  expect(tracos(0, 4, 4)).toEqual([])
})
