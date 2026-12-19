import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { carregarResumos, duracaoDoToken, montarResumos, tokenDemo } from './resumos'

beforeEach(() => vi.useFakeTimers())
afterEach(() => vi.useRealTimers())

it('repete os mesmos números para a mesma conta', () => {
  expect(montarResumos('atlas')).toEqual(montarResumos('atlas'))
  expect(montarResumos('atlas').transacoes[7].realizadas.entradas).toBe(345742.56)
})

it('muda os números ao trocar de conta, inclusive de uma conta desconhecida', () => {
  const atlas = montarResumos('atlas').transacoes[7].realizadas.entradas
  expect(montarResumos('nova-rota').transacoes[7].realizadas.entradas).not.toBe(atlas)
  expect(montarResumos('outra-conta')).toEqual(montarResumos('outra-conta'))
})

it('cresce com o período e nunca devolve valor negativo, vazio ou fracionado em boletos', () => {
  const { transacoes, cobranca } = montarResumos('atelie-verde')
  const entradas = ([7, 15, 30, 60] as const).map((p) => transacoes[p].realizadas.entradas)
  expect(entradas).toEqual([...entradas].sort((a, b) => a - b))
  for (const p of [7, 15, 30, 60] as const) {
    for (const linha of Object.values(cobranca[p])) {
      expect(Number.isInteger(linha.boletos)).toBe(true)
      expect(linha.boletos).toBeGreaterThan(0)
      expect(linha.valor).toBeGreaterThanOrEqual(0)
    }
    expect(transacoes[p].pix.agendadas.quantidade).toBeGreaterThan(0)
  }
})

it('guarda os valores com duas casas decimais', () => {
  const { entradas, saidas } = montarResumos('nova-rota').transacoes[30].pix
  for (const valor of [entradas, saidas])
    expect(Math.round(valor * 100)).toBeCloseTo(valor * 100, 6)
})

it('espera a latência antes de devolver os resumos', async () => {
  const pronto = vi.fn()
  const carga = carregarResumos('atlas', 300).then(pronto)
  await vi.advanceTimersByTimeAsync(299)
  expect(pronto).not.toHaveBeenCalled()
  await vi.advanceTimersByTimeAsync(1)
  await carga
  expect(pronto).toHaveBeenCalledWith(montarResumos('atlas'))
})

it('gera um token de seis dígitos, estável na janela e novo na seguinte', () => {
  const inicio = 1_800_000_000_000 - (1_800_000_000_000 % (duracaoDoToken * 1000))
  const primeiro = tokenDemo(inicio)
  expect(primeiro.codigo).toMatch(/^\d{6}$/)
  expect(primeiro.restante).toBe(duracaoDoToken)
  expect(tokenDemo(inicio + 29_000)).toEqual({ codigo: primeiro.codigo, restante: 1 })
  expect(tokenDemo(inicio + duracaoDoToken * 1000).codigo).not.toBe(primeiro.codigo)
})
