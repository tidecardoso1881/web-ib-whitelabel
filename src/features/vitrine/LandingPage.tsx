import { Link } from 'react-router'
import { ArrowRight, Palette, Share2, MonitorSmartphone } from 'lucide-react'
import { AppBackground } from '@/components/brand/AppBackground'
import { BrandCard } from '@/components/brand/BrandCard'
import { BrandLogo } from '@/components/brand/BrandLogo'
import { LoginPreview } from '@/features/theme-lab/LoginPreview'
import { useBrand } from '@/theme/BrandContext'

const steps = [
  { icon: Palette, title: 'Monte', text: 'Nome, logo, cores, fonte e tela de login.' },
  {
    icon: MonitorSmartphone,
    title: 'Navegue',
    text: 'Entre no banco com a sua marca, no computador ou no celular.',
  },
  {
    icon: Share2,
    title: 'Compartilhe',
    text: 'Mande o link para o seu sócio ou time e peça o seu banco.',
  },
]

/** Página inicial da vitrine (H1.1): o que é, em uma frase, e o botão para começar. */
export function LandingPage() {
  const { brand } = useBrand()
  return (
    <div className="flex min-h-dvh flex-col font-base text-content">
      <AppBackground />
      <header className="flex items-center justify-between gap-4 px-5 py-5 sm:px-10">
        <BrandLogo className="h-10 max-w-40 object-contain sm:h-12" />
        <Link
          to="/componentes"
          className="rounded-md px-3 py-2 text-detail text-content-secondary underline-offset-4 hover:underline"
        >
          Componentes
        </Link>
      </header>

      <main className="mx-auto grid w-full max-w-6xl flex-1 items-center gap-10 px-5 py-8 sm:px-10 lg:grid-cols-[1.1fr_1fr] lg:gap-16">
        <div className="flex flex-col gap-6">
          <p className="text-detail tracking-wide text-brand-primary uppercase">
            Internet banking PJ white-label
          </p>
          <h1 className="font-brand text-section-title text-content">
            Monte o internet banking da sua empresa em minutos.
          </h1>
          <p className="max-w-xl text-body text-content-secondary">
            Escolha nome, logo, cores e a tela de login. Depois navegue pelo banco com a sua marca,
            com dados de exemplo, e compartilhe o resultado.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link
              to="/montar"
              className="inline-flex h-control-md items-center gap-2.5 rounded-md bg-brand-fill px-6 text-button text-on-brand shadow-glow focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-line-focus"
            >
              Monte seu banco
              <ArrowRight aria-hidden className="size-5" />
            </Link>
          </div>
          <ol className="mt-4 grid gap-3 md:grid-cols-3 lg:grid-cols-1 xl:grid-cols-3">
            {steps.map(({ icon: Icon, title, text }) => (
              <li key={title} className="flex flex-col gap-2 rounded-lg bg-surface p-4">
                <span className="flex items-center gap-2 text-subtitle text-content">
                  <Icon aria-hidden className="size-5 text-brand-primary" />
                  {title}
                </span>
                <span className="text-detail text-content-secondary">{text}</span>
              </li>
            ))}
          </ol>
        </div>

        {/* Prévia: o login e o cartão já com a marca de exemplo. */}
        <div aria-hidden className="relative mx-auto w-full max-w-lg">
          <div className="rotate-[-2deg] rounded-lg shadow-card">
            <LoginPreview layout={brand.login.layout} active={false} />
          </div>
          <BrandCard className="absolute -right-2 -bottom-10 w-1/2 rotate-[6deg] sm:-right-6" />
        </div>
      </main>
    </div>
  )
}
