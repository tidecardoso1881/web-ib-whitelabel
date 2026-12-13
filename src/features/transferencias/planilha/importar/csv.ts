type Separador = ';' | ','

const erroAspas = 'As aspas do CSV estão incompletas ou fora de posição.'

export function separadorDoCabecalho(texto: string): Separador {
  let entreAspas = false
  let virgulas = 0
  let pontosEVirgulas = 0
  for (const caractere of texto.trimStart()) {
    if (caractere === '"') entreAspas = !entreAspas
    if (entreAspas) continue
    if (caractere === '\r' || caractere === '\n') break
    if (caractere === ';') pontosEVirgulas++
    if (caractere === ',') virgulas++
  }
  return pontosEVirgulas > virgulas ? ';' : ','
}

/** Separa os registros lógicos e mantém a quebra de linha dentro de um campo entre aspas. */
export function* lerRegistrosCsv(texto: string, separador: Separador): Generator<string[]> {
  let campos: string[] = []
  let campo = ''
  let entreAspas = false
  let aspasFechadas = false

  for (let indice = 0; indice < texto.length; indice++) {
    const caractere = texto.charAt(indice)

    if (entreAspas) {
      if (caractere !== '"') {
        campo += caractere
      } else if (texto.charAt(indice + 1) === '"') {
        campo += '"'
        indice++
      } else {
        entreAspas = false
        aspasFechadas = true
      }
      continue
    }

    if (caractere === separador || caractere === '\r' || caractere === '\n') {
      campos.push(campo.trim())
      campo = ''
      aspasFechadas = false
      if (caractere === separador) continue
      if (caractere === '\r' && texto.charAt(indice + 1) === '\n') indice++
      if (campos.some(Boolean)) yield campos
      campos = []
      continue
    }

    if (caractere === '"') {
      if (aspasFechadas || campo.trim()) throw new Error(erroAspas)
      entreAspas = true
      campo = ''
    } else if (aspasFechadas) {
      if (caractere !== ' ' && caractere !== '\t') throw new Error(erroAspas)
    } else {
      campo += caractere
    }
  }

  if (entreAspas) throw new Error(erroAspas)
  campos.push(campo.trim())
  if (campos.some(Boolean)) yield campos
}
