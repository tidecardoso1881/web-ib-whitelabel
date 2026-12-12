import { useCallback, useMemo, useState } from 'react'
import { DEFAULT_LAYOUT, loadLayout, saveLayout, type HomeLayout } from './layout'

/**
 * Estado da Home: `saved` é o que está guardado; `draft`, o que está sendo mexido no modo
 * "Organizar tela". Cancelar descarta o rascunho; Salvar grava no navegador.
 */
export function useHomeLayout(key: string) {
  const [store, setStore] = useState(() => ({ key, saved: loadLayout(key) }))
  // Outra marca ou outro usuário: lê a Home dele.
  const saved = store.key === key ? store.saved : loadLayout(key)
  if (store.key !== key) setStore({ key, saved })
  const [draft, setDraft] = useState<HomeLayout | null>(null)

  const editing = draft !== null
  const layout = draft ?? saved
  const dirty = useMemo(
    () => editing && JSON.stringify(draft) !== JSON.stringify(saved),
    [editing, draft, saved],
  )

  const start = useCallback(() => setDraft(saved), [saved])
  const cancel = useCallback(() => setDraft(null), [])
  const save = useCallback(() => {
    if (!draft) return
    saveLayout(key, draft)
    setStore({ key, saved: draft })
    setDraft(null)
  }, [draft, key])
  const reset = useCallback(() => setDraft(DEFAULT_LAYOUT), [])
  const update = useCallback(
    (change: (l: HomeLayout) => HomeLayout) => setDraft((d) => (d ? change(d) : d)),
    [],
  )
  return { layout, editing, dirty, start, cancel, save, reset, update }
}
