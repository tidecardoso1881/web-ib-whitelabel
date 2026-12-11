import { layoutLabels } from '@/features/theme-lab/labels'
import { useBrand } from '@/theme/BrandContext'
import { loginLayouts } from '@/theme/brand/schema'
import { LoginMock } from './LoginMock'
import { PortalMock } from './PortalMock'

/** Pré-visualização ao vivo do editor (H1.2 a H1.4): portal navegável e tela de login. */
export function EditorPreview() {
  const { brand, updateBrand } = useBrand()
  return (
    <section aria-label="Pré-visualização" className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <h2 className="text-subtitle text-content">
          Portal{' '}
          <span className="text-detail text-content-secondary">· clique no menu para navegar</span>
        </h2>
        <div className="ib-brand">
          <PortalMock />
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
        <div className="ib-brand">
          <LoginMock layout={brand.login.layout} />
        </div>
      </div>
    </section>
  )
}
