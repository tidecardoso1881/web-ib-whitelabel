import { useLayoutEffect, useRef, useState } from 'react'
import { BrandBackdrop } from '@ib/ui/brand/BrandBackdrop'
import { BrandLogo } from '@ib/ui/brand/BrandLogo'
import { SideNav } from '@ib/ui/navigation/SideNav'
import { NavegacaoContext } from '@ib/ui/navigation/NavegacaoContext'
import { Toaster } from '@ib/ui/feedback/Toaster'
import { useBrand } from '@ib/ui/theme/BrandContext'
import { Conteudo } from './Conteudo'
import { areas, type Tela } from './navegacao'
import { Topo } from './Topo'
import { atendimento } from './dados'
import { ToggleButton } from '@ib/ui/actions/ToggleButton'

// A composição do portal mantém a resolução do P18 em qualquer largura do editor.
const largura = 1440
const altura = 900
const navegacao = {
  rotaLiberada: () => true,
  recursoLiberado: () => true,
  previa: {
    areas,
    incluiPagina: (id: string) => areas.some((area) => area === id),
    incluiAtalho: (id: string) => id === 'receber' || id === 'ted',
  },
}

interface PortalPreviewProps {
  onlyBackground: boolean
}

export function PortalPreview({ onlyBackground }: PortalPreviewProps) {
  const { theme } = useBrand()
  const panel = useRef<HTMLDivElement>(null)
  const scroll = useRef<HTMLDivElement>(null)
  const [scale, setScale] = useState(1)
  const [expanded, setExpanded] = useState(true)
  const [tela, abrir] = useState<Tela>('home')
  const ativa = tela === 'receber' ? 'pix' : tela === 'ted' ? 'transferencias' : tela
  useLayoutEffect(() => {
    const element = panel.current
    if (!element || typeof ResizeObserver === 'undefined') return
    const fit = () => setScale(element.clientWidth / largura)
    fit()
    const observer = new ResizeObserver(fit)
    observer.observe(element)
    return () => observer.disconnect()
  }, [])
  useLayoutEffect(() => {
    if (scroll.current) scroll.current.scrollTop = 0
  }, [tela])
  return (
    <div
      ref={panel}
      className="border-line relative aspect-[8/5] w-full overflow-hidden rounded-lg border"
      style={{ maxWidth: largura }}
    >
      <section
        aria-label="Prévia do portal"
        data-theme={theme}
        className="ib-brand absolute top-0 left-0 origin-top-left overflow-hidden font-base text-content"
        style={{ width: largura, height: altura, transform: 'scale(' + scale + ')' }}
      >
        <BrandBackdrop />
        <div hidden={onlyBackground} className="relative h-full">
          <div ref={scroll} className="flex h-full overflow-y-auto">
            <aside
              aria-label="Navegação da prévia"
              className="sticky top-0 z-10 shrink-0 bg-surface"
            >
              <div className="flex h-20 items-center justify-center">
                <BrandLogo
                  variant={expanded ? 'auto' : 'symbol'}
                  className="h-9 max-w-40 object-contain"
                />
              </div>
              <NavegacaoContext.Provider value={navegacao}>
                <SideNav
                  expanded={expanded}
                  onExpandedChange={setExpanded}
                  activeId={ativa}
                  onSelect={(id) => {
                    const area = areas.find((item) => item === id)
                    if (area) abrir(area)
                  }}
                />
              </NavegacaoContext.Provider>
            </aside>
            <div className="flex min-w-0 flex-1 flex-col">
              <Topo />
              <section aria-label="Conteúdo da prévia" className="flex flex-1 flex-col p-6">
                <Toaster position="top" key={tela} viewportLabel="Avisos da prévia">
                  <Conteudo tela={tela} abrir={abrir} />
                </Toaster>
              </section>
              <footer className="mt-auto flex flex-wrap items-center gap-5 border-t border-line-subtle px-6 py-3 text-detail">
                <BrandLogo className="h-6 max-w-28 object-contain" />
                <div className="flex items-center gap-1">
                  Avalie o internet banking
                  {[1, 2, 3, 4, 5].map((n) => (
                    <ToggleButton
                      key={n}
                      disabled
                      onPressedChange={() => undefined}
                      pressed={false}
                      size="sm"
                      aria-label={'Nota ' + n}
                      className="min-w-0 px-2.5"
                    >
                      {n}
                    </ToggleButton>
                  ))}
                </div>
                <span>
                  <b>Fale conosco</b> {atendimento}
                </span>
                <b className="ml-auto">Ficou com alguma dúvida?</b>
              </footer>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
