import { useCallback, useSyncExternalStore } from 'react'

/** Acompanha uma media query. Sem matchMedia (testes), usa `fallback`. */
export function useMediaQuery(query: string, fallback = true) {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const mq = window.matchMedia?.(query)
      mq?.addEventListener('change', onChange)
      return () => mq?.removeEventListener('change', onChange)
    },
    [query],
  )
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia?.(query).matches ?? fallback,
    () => fallback,
  )
}
