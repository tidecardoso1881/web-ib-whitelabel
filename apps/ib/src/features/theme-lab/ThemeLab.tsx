import { AppBackground } from '@ib/ui/brand/AppBackground'
import { SinergiaNavigation } from '@ib/ui/theme/SinergiaNavigation'
import { SinergiaScope } from '@ib/ui/theme/SinergiaScope'
import { SinergiaThemeControl } from '@ib/ui/theme/SinergiaThemeControl'
import { sinergiaBrand, sinergiaTokens } from '@ib/ui/theme/sinergia'
import { TokenGallery } from './TokenGallery'

const { colors, logo, name } = sinergiaBrand
const darkTokens = sinergiaTokens.dark
const base = colors.base ?? darkTokens['bg-app']
const baseEnd = colors.baseEnd ?? darkTokens['bg-app-end']
const secondary = colors.secondary ?? darkTokens['brand-secondary']

const logos = [
  { label: 'Normal', alt: `Logo normal da ${name}`, src: logo.default },
  { label: 'Negativo', alt: `Logo negativo da ${name}`, src: logo.negative, background: base },
  { label: 'Símbolo', alt: `Símbolo da ${name}`, src: logo.symbol },
]

const palette = [
  { label: 'Primária', sample: colors.primary, value: colors.primary },
  { label: 'Secundária', sample: secondary, value: secondary },
  { label: 'Base', sample: base, value: base },
  {
    label: 'Degradê',
    sample: `linear-gradient(to bottom right, ${base}, ${baseEnd})`,
    value: `${base} → ${baseEnd}`,
  },
]

/** Identidade visual e tokens do design system da Sinergia Soft. */
export function ThemeLab() {
  return (
    <SinergiaScope className="min-h-dvh">
      <AppBackground />

      <header className="flex flex-wrap items-center gap-x-6 gap-y-3 border-b border-line-subtle bg-app/90 px-6 py-3">
        <div className="flex items-center gap-3">
          <img src={logo.symbol} alt="" className="size-9" />
          <span className="text-subtitle">{name}</span>
        </div>
        <SinergiaThemeControl />
        <SinergiaNavigation />
      </header>

      <main className="mx-auto flex max-w-6xl min-w-0 flex-col gap-6 px-6 py-10">
        <h1 className="text-page-title">Tokens e marca</h1>

        <section aria-labelledby="logos" className="flex flex-col gap-4 rounded-lg bg-surface p-6">
          <h2 id="logos" className="text-title text-brand-primary">
            Logos
          </h2>
          <ul className="grid gap-4 md:grid-cols-3">
            {logos.map(({ label, alt, src, background }) => (
              <li key={label}>
                <figure className="flex min-w-0 flex-col gap-2">
                  <div
                    className="flex h-28 items-center justify-center rounded-lg border border-line-subtle bg-light p-4"
                    style={{ background }}
                  >
                    <img src={src} alt={alt} className="max-h-16 max-w-full object-contain" />
                  </div>
                  <figcaption className="text-detail text-content-secondary">{label}</figcaption>
                </figure>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="paleta" className="flex flex-col gap-4 rounded-lg bg-surface p-6">
          <h2 id="paleta" className="text-title text-brand-primary">
            Paleta
          </h2>
          <dl className="grid grid-cols-2 gap-4 md:grid-cols-4">
            {palette.map(({ label, sample, value }) => (
              <div key={label} className="flex min-w-0 flex-col gap-2">
                <dt className="text-label">{label}</dt>
                <dd className="flex flex-col gap-2">
                  <span
                    aria-hidden
                    className="h-14 rounded-md border border-line-subtle"
                    style={{ background: sample }}
                  />
                  <code className="text-caption text-content-secondary">{value}</code>
                </dd>
              </div>
            ))}
          </dl>
        </section>

        <TokenGallery />
      </main>
    </SinergiaScope>
  )
}
