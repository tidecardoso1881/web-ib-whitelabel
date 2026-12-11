import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router'
import { AppBackground } from '@/components/brand/AppBackground'
import { BrandLogo } from '@/components/brand/BrandLogo'
import { cn } from '@/lib/cn'
import { useBrand } from '@/theme/BrandContext'
import type { ThemePreference } from '@/theme/brand/storage'
import { FigmaRef } from './FigmaRef'
import { catalogEntries } from './registry'
import { catalogGroups, type CatalogEntry } from './types'

const themeOptions: { value: ThemePreference; label: string }[] = [
  { value: 'dark', label: 'Escuro' },
  { value: 'light', label: 'Claro' },
  { value: 'system', label: 'Sistema' },
]

const controlClass =
  'h-control-sm rounded-md border border-line-subtle bg-surface px-3 text-detail text-content'

/** Catálogo da Fase 3: cada componente com variantes, estados e a referência do Figma. */
export function CatalogPage({ entries = catalogEntries }: { entries?: CatalogEntry[] }) {
  const { brand, presets, setBrand, updateBrand, theme, themePreference, setThemePreference } =
    useBrand()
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

  const activeTheme = themePreference ?? theme

  return (
    <div className="min-h-dvh font-base text-content">
      <AppBackground />

      <header className="sticky top-0 z-10 flex flex-wrap items-center gap-x-6 gap-y-3 border-b border-line-subtle bg-app/90 px-6 py-3 backdrop-blur">
        <div className="flex items-center gap-3">
          <BrandLogo variant="symbol" className="size-9" />
          <span className="text-subtitle text-content">Componentes</span>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <label className="flex items-center gap-2 text-detail text-content-secondary">
            Marca
            <select
              className={controlClass}
              value={presets.some((p) => p.id === brand.id) ? brand.id : ''}
              onChange={(e) => {
                const preset = presets.find((p) => p.id === e.target.value)
                if (preset) setBrand(preset)
              }}
            >
              {!presets.some((p) => p.id === brand.id) && (
                <option value="">{brand.name} (personalizada)</option>
              )}
              {presets.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </label>

          <label className="flex items-center gap-2 text-detail text-content-secondary">
            Cor principal
            <input
              type="color"
              className="h-control-sm w-10 cursor-pointer rounded-md border border-line-subtle bg-surface"
              value={brand.colors.primary.toLowerCase()}
              onChange={(e) =>
                updateBrand((b) => ({
                  ...b,
                  id: 'personalizada',
                  colors: { ...b.colors, primary: e.target.value.toUpperCase() },
                }))
              }
            />
          </label>

          <div role="group" aria-label="Tema" className="flex gap-1">
            {themeOptions.map((o) => (
              <button
                key={o.value}
                type="button"
                aria-pressed={activeTheme === o.value}
                onClick={() => setThemePreference(o.value)}
                className={cn(
                  'h-control-sm rounded-md px-3 text-detail',
                  activeTheme === o.value
                    ? 'bg-brand-fill text-on-brand'
                    : 'border border-line-subtle text-content-secondary hover:text-content',
                )}
              >
                {o.label}
              </button>
            ))}
          </div>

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

        <nav aria-label="Outras páginas" className="ml-auto flex gap-4 text-detail">
          <Link to="/tema" className="text-brand-primary underline">
            Tokens e marca
          </Link>
          <Link to="/" className="text-brand-primary underline">
            Início
          </Link>
        </nav>
      </header>

      <div className="grid gap-8 px-6 py-8 lg:grid-cols-[14rem_1fr]">
        <nav
          aria-label="Componentes"
          className="lg:sticky lg:top-24 lg:max-h-[calc(100dvh-7rem)] lg:self-start lg:overflow-y-auto"
        >
          <ul className="flex flex-col gap-4">
            {catalogGroups.map((g) => {
              const items = entries.filter((e) => e.group === g.id)
              return (
                <li key={g.id}>
                  <span className="text-label text-brand-primary">{g.label}</span>
                  {items.length > 0 ? (
                    <ul className="mt-1 flex flex-col">
                      {items.map((e) => (
                        <li key={e.id}>
                          <a
                            href={`#${e.id}`}
                            className="block rounded-sm py-1 text-detail text-content-secondary hover:text-content"
                          >
                            {e.name}
                          </a>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-1 text-caption text-content-muted">Chega no passo {g.step}</p>
                  )}
                </li>
              )
            })}
          </ul>
        </nav>

        <main className="flex min-w-0 flex-col gap-10">
          <div>
            <h1 className="text-page-title text-content">Biblioteca de componentes</h1>
            <p className="mt-2 max-w-3xl text-body text-content-secondary">
              Cada componente com suas variações e estados, nas cores da marca escolhida. Troque a
              marca, a cor ou o tema no topo e veja tudo mudar na hora.
            </p>
          </div>

          {catalogGroups.map((g) => {
            const items = entries.filter((e) => e.group === g.id)
            if (items.length === 0) return null
            return (
              <section key={g.id} aria-labelledby={`grupo-${g.id}`} className="flex flex-col gap-6">
                <h2 id={`grupo-${g.id}`} className="text-section-title text-brand-primary">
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
    </div>
  )
}

function EntrySection({ entry, showFigma }: { entry: CatalogEntry; showFigma: boolean }) {
  const withFigma = showFigma && import.meta.env.DEV && (entry.figma?.length ?? 0) > 0
  return (
    <article
      id={entry.id}
      aria-labelledby={`${entry.id}-titulo`}
      className="scroll-mt-24 rounded-lg bg-surface p-6 shadow-card"
    >
      <h3 id={`${entry.id}-titulo`} className="text-title text-content">
        {entry.name}
      </h3>
      <p className="mt-1 text-body text-content-secondary">{entry.description}</p>
      {entry.usage && (
        <ul className="mt-2 list-disc pl-5 text-detail text-content-secondary">
          {entry.usage.map((u) => (
            <li key={u}>{u}</li>
          ))}
        </ul>
      )}
      <div className={cn('mt-5 grid gap-6', withFigma && 'xl:grid-cols-[1fr_20rem]')}>
        <div className="flex min-w-0 flex-col gap-5">{entry.render()}</div>
        {withFigma && (
          <aside aria-label="Referência do Figma" className="flex flex-col gap-4">
            {entry.figma!.map((id) => (
              <FigmaRef key={id} id={id} />
            ))}
          </aside>
        )}
      </div>
    </article>
  )
}
