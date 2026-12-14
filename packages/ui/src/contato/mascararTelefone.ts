/** Máscara do telefone brasileiro: (11) 91234-5678 ou (11) 1234-5678. */
export function mascararTelefone(texto: string): string {
  const d = texto.replace(/\D/g, '').slice(0, 11)
  if (d.length <= 2) return d.length ? `(${d}` : ''
  const ddd = `(${d.slice(0, 2)}) `
  const resto = d.slice(2)
  if (resto.length <= 4) return ddd + resto
  const corte = d.length === 11 ? 7 : 6
  return `${ddd}${d.slice(2, corte)}${d.length > 6 ? '-' + d.slice(corte) : ''}`
}
