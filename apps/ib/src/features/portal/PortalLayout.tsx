import { useEffect, useState } from 'react'
import { Outlet, useLocation, useNavigate } from 'react-router'
import { BrandBackdrop } from '@/components/brand/BrandBackdrop'
import { BrandLogo } from '@/components/brand/BrandLogo'
import { Toaster } from '@/components/feedback/Toaster'
import { SideNav } from '@/components/navigation/SideNav'
import { useMediaQuery } from '@/lib/useMediaQuery'
import { cn } from '@/lib/cn'
import { areaFromPath, areaPath, findArea } from './areas'
import { Footer } from './Footer'
import { Topbar } from './Topbar'
import { ContatoLauncher } from '@/features/contato/ContatoLauncher'
import { PreviewOutlet } from '@/features/vitrine/previa/PreviewOutlet'
import { isPortalPreview } from '@/lib/portalPreview'

/**
 * Moldura do banco (E3): menu lateral, topo, a área atual e o rodapé. No computador o menu
 * começa aberto. Regra de zoom do Tide (12/12), em larguras equivalentes a partir de 1440 px:
 * até ~125% (≥ 1150 px) menu completo; até ~175% (≥ 820 px) só ícones, abrindo por cima;
 * até 200% (≥ 720 px) o menu some atrás do botão ☰ do topo e abre como gaveta.
 */
export function PortalLayout() {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const wide = useMediaQuery('(min-width: 1150px)')
  const icons = useMediaQuery('(min-width: 820px)')
  const [expanded, setExpanded] = useState(wide)
  useEffect(() => setExpanded(wide), [wide])
  const overlay = !wide && expanded
  // Gaveta: abaixo de ~175% o menu só aparece quando aberto pelo ☰.
  const drawer = !icons

  return (
    <div className="relative flex min-h-dvh font-base text-content">
      <BrandBackdrop className="fixed inset-0 -z-10" />
      {/* No tablet o menu fica por cima da tela; este espaço guarda o lugar dos ícones. */}
      {!wide && icons && <div aria-hidden className="w-18 shrink-0" />}
      {(!drawer || expanded) && (
        <aside
          className={cn(
            'top-0 z-30 flex h-dvh shrink-0 flex-col',
            wide ? 'sticky' : 'fixed left-0',
            // Por cima da tela o fundo é opaco; aberto, o menu rola se a tela for baixa.
            overlay ? 'overflow-y-auto bg-app shadow-md' : 'bg-surface',
          )}
        >
          <div className={cn('flex h-20 items-center', expanded ? 'px-6' : 'justify-center')}>
            <BrandLogo
              variant={expanded ? 'auto' : 'symbol'}
              className={expanded ? 'h-9 max-w-40 object-contain' : 'size-9 object-contain'}
            />
          </div>
          <SideNav
            expanded={expanded}
            onExpandedChange={setExpanded}
            activeId={areaFromPath(pathname)}
            onSelect={(id) => {
              const area = findArea(id)
              if (area) navigate(areaPath(area))
              if (!wide) setExpanded(false)
            }}
            className="flex-1"
          />
        </aside>
      )}
      {overlay && (
        <button
          type="button"
          aria-label="Fechar menu"
          tabIndex={-1}
          onClick={() => setExpanded(false)}
          className="fixed inset-0 z-20 bg-overlay"
        />
      )}
      <div className="relative flex min-w-0 flex-1 flex-col">
        <Topbar onOpenMenu={drawer ? () => setExpanded(true) : undefined} />
        <main id="conteudo" className="flex flex-1 flex-col px-6 py-6">
          <Toaster position="top">
            {isPortalPreview ? (
              <PreviewOutlet />
            ) : (
              <>
                <Outlet />
                <ContatoLauncher />
              </>
            )}
          </Toaster>
        </main>
        <Footer />
      </div>
    </div>
  )
}
