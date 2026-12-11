/** Uma tecla do teclado virtual: dois números que a pessoa vê juntos. */
export type KeyPair = readonly [number, number]

/** Embaralha os 10 números em 5 pares. Cada abertura troca a ordem, contra quem espia a tela. */
export function shufflePairs(random: () => number = Math.random): KeyPair[] {
  const digits = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]
  for (let i = digits.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[digits[i], digits[j]] = [digits[j], digits[i]]
  }
  return [0, 2, 4, 6, 8].map((i) => {
    const a = digits[i]
    const b = digits[i + 1]
    return (a < b ? [a, b] : [b, a]) as KeyPair
  })
}
