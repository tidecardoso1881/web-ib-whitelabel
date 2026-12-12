/**
 * Ordem e visibilidade dos atalhos de uma faixa, guardadas no navegador (P00e).
 * Formato salvo: {"versao":2,"ordem":[ids],"ocultos":[ids]}. O formato antigo era só o array
 * dos ids visíveis e continua sendo lido.
 */
export interface EstadoAtalhos {
  /** Todos os ids, na ordem em que aparecem (os ocultos guardam o lugar deles). */
  ordem: string[]
  ocultos: string[]
}

const unicos = (ids: string[]) => [...new Set(ids)]

/** Estado padrão: todos visíveis, na ordem predefinida da área. */
export function estadoPadrao(padrao: string[]): EstadoAtalhos {
  return { ordem: [...padrao], ocultos: [] }
}

/** Junta o que foi salvo com os atalhos de hoje: tira ids que não existem mais e põe os novos, visíveis, no fim. */
function ajustar(ordem: string[], ocultos: string[], padrao: string[]): EstadoAtalhos {
  const existe = (id: string) => padrao.includes(id)
  const ordemValida = unicos(ordem.filter(existe))
  const ocultosValidos = unicos(ocultos.filter(existe))
  const novos = padrao.filter((id) => !ordemValida.includes(id) && !ocultosValidos.includes(id))
  const faltamNaOrdem = ocultosValidos.filter((id) => !ordemValida.includes(id))
  return { ordem: [...ordemValida, ...faltamNaOrdem, ...novos], ocultos: ocultosValidos }
}

const ehListaDeTextos = (v: unknown): v is string[] =>
  Array.isArray(v) && v.every((x) => typeof x === 'string')

/** Lê o valor guardado. Qualquer coisa inválida volta ao padrão (nunca quebra a tela). */
export function lerAtalhos(bruto: string | null, padrao: string[]): EstadoAtalhos {
  if (!bruto) return estadoPadrao(padrao)
  let salvo: unknown
  try {
    salvo = JSON.parse(bruto)
  } catch {
    return estadoPadrao(padrao)
  }
  // Formato antigo: lista dos visíveis; o que não estava nela fica oculto.
  if (ehListaDeTextos(salvo)) {
    return { ordem: [...padrao], ocultos: padrao.filter((id) => !salvo.includes(id)) }
  }
  if (typeof salvo === 'object' && salvo !== null) {
    const { versao, ordem, ocultos } = salvo as Record<string, unknown>
    if (versao === 2 && ehListaDeTextos(ordem) && ehListaDeTextos(ocultos)) {
      return ajustar(ordem, ocultos, padrao)
    }
  }
  return estadoPadrao(padrao)
}

export function serializarAtalhos(estado: EstadoAtalhos): string {
  return JSON.stringify({ versao: 2, ordem: estado.ordem, ocultos: estado.ocultos })
}

/** Ids visíveis, na ordem. */
export function visiveis(estado: EstadoAtalhos): string[] {
  return estado.ordem.filter((id) => !estado.ocultos.includes(id))
}

/** Move um id para outra posição da ordem (sem mudar quem está oculto). */
export function mover(estado: EstadoAtalhos, id: string, para: number): EstadoAtalhos {
  const de = estado.ordem.indexOf(id)
  if (de < 0 || para < 0 || para >= estado.ordem.length || de === para) return estado
  const ordem = [...estado.ordem]
  ordem.splice(de, 1)
  ordem.splice(para, 0, id)
  return { ...estado, ordem }
}

export function alternarVisivel(
  estado: EstadoAtalhos,
  id: string,
  mostrar: boolean,
): EstadoAtalhos {
  const ocultos = mostrar ? estado.ocultos.filter((x) => x !== id) : unicos([...estado.ocultos, id])
  return { ...estado, ocultos }
}
