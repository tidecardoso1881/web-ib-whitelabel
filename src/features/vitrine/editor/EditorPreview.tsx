import { Eye, EyeOff } from 'lucide-react'
import { useState } from 'react'
import { layoutLabels } from '@/features/theme-lab/labels'
import { useBrand } from '@/theme/BrandContext'
import { loginLayouts } from '@/theme/brand/schema'
import { LoginMock } from './LoginMock'
import { PortalMock } from './PortalMock'

/** Pré-visualização ao vivo do editor (H1.2 a H1.4): portal navegável e tela de login. */
export function EditorPreview() {
  const { brand, updateBrand } = useBrand()
  const [onlyBackground, setOnlyBackground] = useState(false)
  return (
    <section aria-label="Pré-visualização" className="flex flex-col gap-6">
      <button
        type="button"
        aria-pressed={onlyBackground}
        onClick={() => setOnlyBackground((v) => !v)}
        className="flex h-control-sm items-center gap-2 self-end rounded-md border border-brand-primary px-4 text-button text-brand-primary hover:bg-brand-primary-subtle"
      >
        {onlyBackground ? (
          <Eye aria-hidden className="size-4" />
        ) : (
          <EyeOff aria-hidden className="size-4" />
        )}
        {onlyBackground ? 'Mostrar o conteúdo' : 'Ver só o fundo'}
      </button>
      <div className="flex flex-col gap-2">
        <h2 className="text-subtitle text-content">
          Portal{' '}
          <span className="text-detail text-content-secondary">· clique no menu para navegar</span>
        </h2>
        <div className="ib-brand">
          <PortalMock onlyBackground={onlyBackground} />
        </div>
      </div>
      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-subtitle text-content">Login</h2>
          <div
            role="group"
            aria-label="Visão do login"
            className="flex gap-1 rounded-md bg-surface p-1"
          >
            {loginLayouts.map((layout) => {
              const on = brand.login.layout === layout
              return (
                <button
                  key={layout}
                  type="button"
                  aria-pressed={on}
                  onClick={() =>
                    updateBrand((b) => ({
                      ...b,
                      id: 'personalizada',
                      login: { ...b.login, layout },
                    }))
                  }
                  className={`rounded-sm px-3 py-1.5 text-detail focus-visible:outline-2 focus-visible:outline-line-focus ${
                    on ? 'bg-brand-fill text-on-brand' : 'text-content-secondary hover:text-content'
                  }`}
                >
                  {layoutLabels[layout]}
                </button>
              )
            })}
          </div>
        </div>
        {brand.login.layout === 'background-card' && (
          <label className="flex items-center gap-3 self-end text-detail text-content">
            Transparência do cartão: {100 - brand.login.cardOpacity}%
            <input
              type="range"
              min={0}
              max={60}
              value={100 - brand.login.cardOpacity}
              onChange={(e) =>
                updateBrand((b) => ({
                  ...b,
                  id: 'personalizada',
                  login: { ...b.login, cardOpacity: 100 - Number(e.target.value) },
                }))
              }
              className="w-40 accent-brand-primary"
            />
          </label>
        )}
        <div className="ib-brand ib-brand-light">
          <LoginMock layout={brand.login.layout} onlyBackground={onlyBackground} />
        </div>
      </div>
    </section>
  )
}
