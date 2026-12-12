import { useSyncExternalStore, type ReactNode } from 'react'
import { MonitorSmartphone } from 'lucide-react'
import { AppBackground } from '@/components/brand/AppBackground'

/** Largura mínima suportada: tablet em pé (768 px). Decisão do Tide: computador e tablet. */
export const MIN_WIDTH_QUERY = '(min-width: 768px)'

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
    <main className="ib-tool grid min-h-dvh place-items-center bg-app p-6 text-center font-base text-content">
      <AppBackground />
      <div className="flex max-w-sm flex-col items-center gap-5">
        <img src="/brands/sinergia-soft/logo-negativo.svg" alt="Sinergia Soft" className="h-12" />
        <MonitorSmartphone aria-hidden className="size-10 text-brand-primary" />
        <h1 className="text-title text-content">
          Esta demonstração foi feita para computador e tablet
        </h1>
        <p className="text-body text-content-secondary">
          Abra este endereço numa tela maior. Se já estiver no computador, deixe a janela mais larga
          ou diminua o zoom do navegador (Ctrl e a tecla de menos).
        </p>
      </div>
    </main>
  )
}
