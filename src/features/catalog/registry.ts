import { catalogGroups, type CatalogEntry, type CatalogGroupId } from './types'

type CatalogModule = { default: CatalogEntry | CatalogEntry[] }

// Cada componente tem um arquivo *.catalog.tsx ao lado dele. Nenhuma lista central para editar.
const modules = import.meta.glob<CatalogModule>('/src/components/**/*.catalog.tsx', {
  eager: true,
})

export function collectEntries(mods: Record<string, CatalogModule>): CatalogEntry[] {
  const groupOrder = new Map<CatalogGroupId, number>(catalogGroups.map((g, i) => [g.id, i]))
  const entries = Object.values(mods).flatMap((m) =>
    Array.isArray(m.default) ? m.default : [m.default],
  )
  const seen = new Set<string>()
  for (const e of entries) {
    if (seen.has(e.id)) throw new Error(`Catálogo: id repetido "${e.id}"`)
    seen.add(e.id)
  }
  return entries.sort(
    (a, b) =>
      (groupOrder.get(a.group) ?? 99) - (groupOrder.get(b.group) ?? 99) ||
      (a.order ?? 50) - (b.order ?? 50) ||
      a.name.localeCompare(b.name, 'pt-BR'),
  )
}

export const catalogEntries = collectEntries(modules)
