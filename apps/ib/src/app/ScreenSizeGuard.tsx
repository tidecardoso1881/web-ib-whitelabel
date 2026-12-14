import { useSyncExternalStore, type ReactNode } from 'react'
import { MonitorSmartphone } from 'lucide-react'
import { AppBackground } from '@/components/brand/AppBackground'

/**
 * Largura mínima suportada: 720 px, o mesmo que um notebook de 1440 px com zoom de 200%
 * (o navegador não informa o zoom, só a largura útil). Decisão do Tide: computador e tablet.
 */
export const MIN_WIDTH_QUERY = '(min-width: 720px)'

function subscribe(onChange: () => void) {
  const mq = window.matchMedia?.(MIN_WIDTH_QUERY)
  mq?.addEventListener('change', onChange)
  return () => mq?.removeEventListener('change', onChange)
}

/** Sem matchMedia (testes), considera tela larga. */
const isWideEnough = () => window.matchMedia?.(MIN_WIDTH_QUERY).matches ?? true

/**
 * Em tela menor que um tablet (celular, janela estreita ou zoom alto) mostra um aviso
 * no lugar da página (H3.6). Ao alargar, a página volta na hora.
 */
export function ScreenSizeGuard({ children }: { children: ReactNode }) {
  const wide = useSyncExternalStore(subscribe, isWideEnough, () => true)
  if (wide) return children
  return (
    <main className="ib-tool grid h-dvh place-items-center overflow-hidden bg-app p-4 text-center font-base text-content">
      <AppBackground />
      <div className="flex w-full max-w-sm flex-col items-center gap-3">
        <img
          src="/brands/sinergia-soft/logo-negativo.svg"
          alt="Sinergia Soft"
          className="h-8 max-w-full"
        />
        <MonitorSmartphone aria-hidden className="size-7 text-brand-primary" />
        <h1 className="text-subtitle text-balance text-content">
          Esta demonstração foi feita para computador e tablet
        </h1>
        <p className="text-detail text-pretty text-content-secondary">
          Abra este endereço numa tela maior. Se já estiver no computador, deixe a janela mais larga
          ou diminua o zoom do navegador (Ctrl e a tecla de menos).
        </p>
      </div>
    </main>
  )
}
