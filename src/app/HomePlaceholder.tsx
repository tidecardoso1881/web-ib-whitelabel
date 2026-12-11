import { Link } from 'react-router'
import { AppBackground } from '@/components/brand/AppBackground'
import { BrandLogo } from '@/components/brand/BrandLogo'

export function HomePlaceholder() {
  return (
    <main className="grid min-h-dvh place-items-center p-8 text-center">
      <AppBackground />
      <div className="flex flex-col items-center gap-6">
        <BrandLogo className="h-20" />
        <p className="text-body text-content-secondary">
          Fundação de tokens e marca pronta. As telas chegam a partir do Figma.
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          <Link
            to="/componentes"
            className="rounded-md bg-brand-fill px-6 py-2.5 text-button text-on-brand hover:opacity-90"
          >
            Ver os componentes
          </Link>
          <Link
            to="/tema"
            className="rounded-md border border-brand-primary px-6 py-2.5 text-button text-brand-primary hover:bg-brand-primary-subtle"
          >
            Tokens e marca
          </Link>
        </div>
      </div>
    </main>
  )
}
