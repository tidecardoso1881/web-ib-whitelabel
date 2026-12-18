export const lado = 21

/** Desenho de demonstração com cara de QR code: três marcadores de canto e o miolo sempre igual. Não codifica nada. */
export function matrizQr() {
  const celulas = Array.from({ length: lado }, () => Array.from({ length: lado }, () => false))
  let semente = 20261218
  for (let linha = 0; linha < lado; linha++) {
    for (let coluna = 0; coluna < lado; coluna++) {
      semente = (Math.imul(semente, 1664525) + 1013904223) >>> 0
      celulas[linha]![coluna] = semente >>> 28 > 6
    }
  }
  for (const [linha, coluna] of [
    [0, 0],
    [0, lado - 7],
    [lado - 7, 0],
  ] as const) {
    for (let a = -1; a <= 7; a++) {
      for (let b = -1; b <= 7; b++) {
        const alvo = celulas[linha + a]?.[coluna + b]
        if (alvo === undefined) continue
        const borda = a === 0 || a === 6 || b === 0 || b === 6
        const miolo = a >= 2 && a <= 4 && b >= 2 && b <= 4
        celulas[linha + a]![coluna + b] = a >= 0 && a <= 6 && b >= 0 && b <= 6 && (borda || miolo)
      }
    }
  }
  return celulas
}
