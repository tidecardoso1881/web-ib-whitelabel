import { Link } from 'react-router'
import { AppBackground } from '@/components/brand/AppBackground'
import { BrandCard } from '@/components/brand/BrandCard'
import { BrandLogo } from '@/components/brand/BrandLogo'
import { useBrand } from '@/theme/BrandContext'
import { loginLayouts } from '@/theme/brand/schema'
import { BrandPanel } from './BrandPanel'
import { layoutLabels } from './labels'
import { LoginPreview } from './LoginPreview'
import { TokenGallery } from './TokenGallery'

/** Página de teste da Fase 2: todos os tokens e a troca de marca ao vivo. */
export function ThemeLab() {
  const { brand, theme } = useBrand()

  return (
    <div className="min-h-dvh font-base text-content">
      <AppBackground />
      <header className="flex flex-wrap items-center justify-between gap-4 px-8 pt-8">
        <div className="flex items-center gap-4">
          <BrandLogo className="h-14" />
        </div>
        <div className="flex items-center gap-4 text-detail text-content-secondary">
          <span>
            Tema {theme === 'dark' ? 'escuro' : 'claro'} · {brand.name}
          </span>
          <Link to="/" className="text-brand-primary underline">
            Início
          </Link>
        </div>
      </header>

      <div className="grid gap-6 p-8 lg:grid-cols-[22rem_1fr]">
        <div className="lg:sticky lg:top-8 lg:max-h-[calc(100dvh-4rem)] lg:overflow-y-auto">
          <BrandPanel />
        </div>

        <main className="flex min-w-0 flex-col gap-6">
          <h1 className="text-page-title text-content">Tokens e marca</h1>

          <section
            aria-labelledby="marca-aplicada"
            className="grid gap-6 rounded-lg bg-surface p-6 xl:grid-cols-2"
          >
            <div className="flex flex-col gap-4">
              <h2 id="marca-aplicada" className="text-title text-brand-primary">
                Logo e cartão da marca
              </h2>
              <div className="grid grid-cols-2 gap-3">
                <div className="flex h-28 items-center justify-center rounded-lg bg-light p-4">
                  <BrandLogo surface="light" className="max-h-16 max-w-full object-contain" />
                </div>
                <div className="flex h-28 items-center justify-center rounded-lg bg-linear-to-br from-brand-gradient-from to-brand-gradient-to p-4">
                  <BrandLogo surface="dark" className="max-h-16 max-w-full object-contain" />
                </div>
              </div>
              <p className="text-detail text-content-secondary">
                O cartão do destaque da Home é desenhado em código: usa o logo negativo e o degradê
                da marca, e muda junto quando você troca o logo ou a cor.
              </p>
            </div>
            <BrandCard className="w-full max-w-md justify-self-center" />
          </section>

          <section
            aria-labelledby="login"
            className="flex flex-col gap-4 rounded-lg bg-surface p-6"
          >
            <h2 id="login" className="text-title text-brand-primary">
              Layouts de login
            </h2>
            <p className="text-detail text-content-secondary">
              Prévia simplificada. O login completo é construído no épico Login usando a opção
              escolhida aqui.
            </p>
            <ul className="grid gap-4 md:grid-cols-3">
              {loginLayouts.map((layout) => (
                <li key={layout} className="flex flex-col gap-2">
                  <LoginPreview layout={layout} active={brand.login.layout === layout} />
                  <span
                    className={`text-detail ${brand.login.layout === layout ? 'font-bold text-brand-primary' : 'text-content-secondary'}`}
                  >
                    {layoutLabels[layout]}
                    {brand.login.layout === layout ? ' (escolhido)' : ''}
                  </span>
                </li>
              ))}
            </ul>
          </section>

          <TokenGallery />
        </main>
      </div>
    </div>
  )
}
