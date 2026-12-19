import { expect, it } from 'vitest'
import { lado, matrizQr } from './qr'

it('desenha sempre a mesma grade quadrada', () => {
  const matriz = matrizQr()
  expect(matriz).toHaveLength(lado)
  for (const linha of matriz) expect(linha).toHaveLength(lado)
  expect(matrizQr()).toEqual(matriz)
})

it('põe um marcador de 7 por 7 em três cantos e deixa o quarto livre', () => {
  const m = matrizQr()
  for (const [l, c] of [
    [0, 0],
    [0, lado - 7],
    [lado - 7, 0],
  ] as const) {
    expect(m[l]![c]).toBe(true)
    expect(m[l + 6]![c + 6]).toBe(true)
    expect(m[l + 3]![c + 3]).toBe(true)
    expect(m[l + 1]![c + 1]).toBe(false)
    expect(m[l + 5]![c + 5]).toBe(false)
  }
  const livre = m.slice(lado - 7).flatMap((linha) => linha.slice(lado - 7))
  expect(livre.some(Boolean) && livre.some((celula) => !celula)).toBe(true)
})

it('separa os marcadores do miolo com uma faixa clara', () => {
  const m = matrizQr()
  expect(m[7]!.slice(0, 8).every((celula) => !celula)).toBe(true)
  expect(m.slice(0, 8).every((linha) => !linha[7])).toBe(true)
})
