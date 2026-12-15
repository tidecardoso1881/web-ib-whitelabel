import { useEffect, useState } from 'react'
import { useLocation } from 'react-router'
import { AppBackground } from '@ib/ui/brand/AppBackground'
import { cn } from '@ib/ui/lib/cn'
import { SinergiaNavigation } from '@ib/ui/theme/SinergiaNavigation'
import { SinergiaScope } from '@ib/ui/theme/SinergiaScope'
import { SinergiaThemeControl } from '@ib/ui/theme/SinergiaThemeControl'
import { FigmaRef } from './FigmaRef'
import { catalogEntries } from './registry'
import { catalogGroups, type CatalogEntry } from './types'

/** Catálogo da Fase 3: cada componente com variantes, estados e a referência do Figma. */
export function CatalogPage({ entries = catalogEntries }: { entries?: CatalogEntry[] }) {
  const [showFigma, setShowFigma] = useState(import.meta.env.DEV)
  const { hash } = useLocation()

  useEffect(() => {
    if (!hash) return
    try {
      document.getElementById(decodeURIComponent(hash.slice(1)))?.scrollIntoView()
    } catch {
      // Endereço com # malformado: só não rola a página.
    }
  }, [hash])

  return (
    <SinergiaScope className="min-h-dvh">
      <AppBackground />

      <header className="sticky top-0 z-10 flex flex-wrap items-center gap-x-6 gap-y-3 border-b border-line-subtle bg-app/90 px-6 py-3 backdrop-blur">
        <img src="/brands/sinergia-soft/symbol.svg" alt="Sinergia Soft" className="size-9" />

        <div className="flex flex-wrap items-center gap-4">
          <SinergiaThemeControl />

          {import.meta.env.DEV && (
            <label className="flex items-center gap-2 text-detail text-content-secondary">
              <input
                type="checkbox"
                checked={showFigma}
                onChange={(e) => setShowFigma(e.target.checked)}
                className="size-4 accent-brand-fill"
              />
              Referência do Figma
            </label>
          )}
        </div>

        <SinergiaNavigation />
      </header>

      <div className="mx-auto grid max-w-[90rem] gap-10 px-6 py-10 lg:grid-cols-[13rem_minmax(0,1fr)]">
        <nav
          aria-label="Componentes"
          className="lg:sticky lg:top-24 lg:max-h-[calc(100dvh-7rem)] lg:self-start lg:overflow-y-auto"
        >
          <ol className="flex flex-col gap-5">
            {catalogGroups.map((g, i) => {
              const items = entries.filter((e) => e.group === g.id)
              const ready = items.length > 0
              return (
                <li key={g.id}>
                  <span
                    className={cn(
                      'flex items-baseline gap-2 text-label',
                      ready ? 'text-content' : 'text-content-muted',
                    )}
                  >
                    <span className="text-caption text-content-muted tabular-nums">
                      {String(i + 1).padStart(2, '0')}
                    </span>
                    {g.label}
                  </span>
                  {ready ? (
                    <ul className="mt-1.5 ml-1 flex flex-col">
                      {items.map((e) => (
                        <li key={e.id}>
                          <a
                            href={`#${e.id}`}
                            className="block border-l-2 border-line-subtle py-1 pl-4 text-detail text-content-secondary hover:border-brand-primary hover:text-content"
                          >
                            {e.name}
                          </a>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-0.5 pl-6 text-caption text-content-muted">passo {g.step}</p>
                  )}
                </li>
              )
            })}
          </ol>
        </nav>

        <main className="flex min-w-0 flex-col gap-14">
          <div className="flex flex-col gap-2">
            <p className="text-caption tracking-widest text-brand-primary uppercase">
              Design system · Sinergia Soft
            </p>
            <h1 className="text-page-title text-content">Biblioteca de componentes</h1>
            <p className="max-w-2xl text-body text-content-secondary">
              Variantes e estados dos componentes da Sinergia Soft nos temas escuro e claro.
            </p>
          </div>

          {catalogGroups.map((g, i) => {
            const items = entries.filter((e) => e.group === g.id)
            if (items.length === 0) return null
            return (
              <section key={g.id} aria-labelledby={`grupo-${g.id}`} className="flex flex-col gap-8">
                <h2
                  id={`grupo-${g.id}`}
                  className="flex items-baseline gap-3 border-b border-line-subtle pb-3 text-section-title text-content"
                >
                  <span className="text-subtitle text-brand-primary tabular-nums">
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  {g.label}
                </h2>
                {items.map((entry) => (
                  <EntrySection key={entry.id} entry={entry} showFigma={showFigma} />
                ))}
              </section>
            )
          })}
        </main>
      </div>
    </SinergiaScope>
  )
}

function EntrySection({ entry, showFigma }: { entry: CatalogEntry; showFigma: boolean }) {
  const refs = showFigma && import.meta.env.DEV ? (entry.figma ?? []) : []
  return (
    <article
      id={entry.id}
      aria-labelledby={`${entry.id}-titulo`}
      className="flex scroll-mt-24 flex-col gap-5"
    >
      <header className="flex flex-wrap items-start justify-between gap-6">
        <div className="flex max-w-2xl min-w-0 flex-1 flex-col gap-2">
          <h3 id={`${entry.id}-titulo`} className="text-title text-content">
            {entry.name}
          </h3>
          <p className="text-body text-content-secondary">{entry.description}</p>
          {entry.usage && (
            <ul className="flex flex-col gap-1 text-detail text-content-secondary">
              {entry.usage.map((u) => (
                <li key={u} className="flex gap-2">
                  <span
                    aria-hidden
                    className="mt-2 size-1 shrink-0 rounded-full bg-brand-primary"
                  />
                  {u}
                </li>
              ))}
            </ul>
          )}
        </div>
        {refs.length > 0 && (
          <aside aria-label={`Referência do Figma: ${entry.name}`} className="flex flex-wrap gap-3">
            {refs.map((id) => (
              <FigmaRef key={id} id={id} />
            ))}
          </aside>
        )}
      </header>
      <div className="grid gap-x-5 gap-y-6 md:grid-cols-2">{entry.render()}</div>
    </article>
  )
}
