import type { ReactNode } from 'react'
import type { CategoriaAjuda, PerguntaAjuda } from '@/servicos/contratos/ajuda'

/** Texto sem acento e sem maiúsculas, com o índice de cada letra no texto original. */
function normalizarComIndices(texto: string) {
  let normal = ''
  const indices: number[] = []
  let i = 0
  for (const letra of texto) {
    const parte = letra
      .normalize('NFD')
      .replace(/\p{Diacritic}/gu, '')
      .toLowerCase()
    for (let k = 0; k < parte.length; k++) indices.push(i)
    normal += parte
    i += letra.length
  }
  return { normal, indices }
}

export function normalizar(texto: string) {
  return normalizarComIndices(texto).normal
}

/** A pergunta aparece quando o termo está na pergunta ou na resposta. */
export function combina(p: PerguntaAjuda, termo: string) {
  const t = normalizar(termo.trim())
  if (!t) return true
  return normalizar(p.pergunta).includes(t) || normalizar(p.resposta).includes(t)
}

export function filtrar(categorias: CategoriaAjuda[], termo: string): CategoriaAjuda[] {
  if (!termo.trim()) return categorias
  return categorias
    .map((c) => ({ ...c, perguntas: c.perguntas.filter((p) => combina(p, termo)) }))
    .filter((c) => c.perguntas.length > 0)
}

/** Texto com o termo marcado (sem acento e sem maiúsculas). Sem termo, devolve o texto. */
export function Destacar({ texto, termo }: { texto: string; termo: string }): ReactNode {
  const t = normalizar(termo.trim())
  if (!t) return texto
  const { normal, indices } = normalizarComIndices(texto)
  const partes: ReactNode[] = []
  let cursor = 0
  let achou = normal.indexOf(t)
  while (achou !== -1) {
    const ini = indices[achou]
    const fim = indices[achou + t.length - 1] + 1
    if (ini >= cursor) {
      if (ini > cursor) partes.push(texto.slice(cursor, ini))
      partes.push(
        <mark key={ini} className="rounded-sm bg-brand-fill px-0.5 text-on-brand">
          {texto.slice(ini, fim)}
        </mark>,
      )
      cursor = fim
    }
    achou = normal.indexOf(t, achou + t.length)
  }
  if (cursor < texto.length) partes.push(texto.slice(cursor))
  return partes
}
