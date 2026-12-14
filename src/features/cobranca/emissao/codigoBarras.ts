const padroes = [
  '11331',
  '31113',
  '13113',
  '33111',
  '11313',
  '31311',
  '13311',
  '11133',
  '31131',
  '13131',
]
const margem = 10

/** Intercalado 2 de 5. O primeiro número do par define barras e o segundo define espaços. */
export function desenharBarras(codigo: string) {
  if (!/^\d{44}$/.test(codigo)) return { barras: [], largura: 0 }
  const modulos = [1, 1, 1, 1]
  for (let indice = 0; indice < codigo.length; indice += 2) {
    const barras = padroes[Number(codigo[indice])]
    const espacos = padroes[Number(codigo[indice + 1])]
    for (let posicao = 0; posicao < 5; posicao++) {
      modulos.push(Number(barras[posicao]), Number(espacos[posicao]))
    }
  }
  modulos.push(3, 1, 1)
  const barras: { x: number; largura: number }[] = []
  let x = margem
  modulos.forEach((largura, indice) => {
    if (indice % 2 === 0) barras.push({ x, largura })
    x += largura
  })
  return { barras, largura: x + margem }
}
