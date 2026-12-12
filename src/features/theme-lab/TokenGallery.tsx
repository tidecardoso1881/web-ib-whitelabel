import type { ReactNode } from 'react'
import { AA_TEXT, brandTokenNames, wcagContrast, type BrandTokenName } from '@/theme/brand/derive'
import { sinergiaBrand, sinergiaTokens } from '@/theme/sinergia'

interface SectionProps {
  id: string
  title: string
  children: ReactNode
}

function Section({ id, title, children }: SectionProps) {
  return (
    <section aria-labelledby={id} className="flex flex-col gap-4 rounded-lg bg-surface p-6">
      <h2 id={id} className="text-title text-brand-primary">
        {title}
      </h2>
      {children}
    </section>
  )
}

const colorGroups: { title: string; items: { token: string; label: string }[] }[] = [
  {
    title: 'Fundos',
    items: [
      { token: 'bg-app', label: 'app' },
      { token: 'bg-app-end', label: 'app-end' },
      { token: 'bg-surface', label: 'surface' },
      { token: 'bg-surface-raised', label: 'surface-raised' },
      { token: 'bg-overlay', label: 'overlay' },
      { token: 'bg-light', label: 'light' },
      { token: 'bg-light-subtle', label: 'light-subtle' },
    ],
  },
  {
    title: 'Textos',
    items: [
      { token: 'content-primary', label: 'content' },
      { token: 'content-secondary', label: 'content-secondary' },
      { token: 'content-muted', label: 'content-muted' },
      { token: 'content-on-light', label: 'content-on-light' },
      { token: 'content-on-light-secondary', label: 'content-on-light-secondary' },
      { token: 'content-on-brand', label: 'on-brand' },
      { token: 'content-on-action', label: 'on-action' },
    ],
  },
  {
    title: 'Marca',
    items: [
      { token: 'brand-primary', label: 'brand-primary' },
      { token: 'brand-fill', label: 'brand-fill' },
      { token: 'brand-primary-hover', label: 'brand-primary-hover' },
      { token: 'brand-primary-soft', label: 'brand-primary-soft' },
      { token: 'brand-primary-subtle', label: 'brand-primary-subtle' },
      { token: 'brand-secondary', label: 'brand-secondary' },
      { token: 'brand-strong', label: 'brand-strong' },
      { token: 'brand-gradient-from', label: 'brand-gradient-from' },
      { token: 'brand-gradient-to', label: 'brand-gradient-to' },
      { token: 'brand-action', label: 'brand-action' },
    ],
  },
  {
    title: 'Linhas',
    items: [
      { token: 'line-subtle', label: 'line-subtle' },
      { token: 'line-focus', label: 'line-focus' },
      { token: 'line-light', label: 'line-light' },
    ],
  },
  {
    title: 'Feedback',
    items: [
      { token: 'feedback-danger', label: 'danger' },
      { token: 'feedback-success', label: 'success' },
      { token: 'feedback-warning', label: 'warning' },
      { token: 'feedback-attention', label: 'attention' },
      { token: 'feedback-info', label: 'info' },
      { token: 'feedback-positive', label: 'positive' },
    ],
  },
  {
    title: 'Gráficos',
    items: Array.from({ length: 12 }, (_, i) => ({
      token: `chart-${i + 1}`,
      label: `chart-${i + 1}`,
    })),
  },
]

const typeStyles = [
  ['text-page-title', 'Título da página', '30/35 regular'],
  ['text-section-title', 'Título de seção', '30/35 negrito'],
  ['text-modal-title', 'Título do modal', '28/33 regular'],
  ['text-title', 'Título do widget', '24/28 regular'],
  ['text-subtitle', 'Subtítulo', '18/21 médio'],
  ['text-body', 'Corpo do texto', '18/21 regular'],
  ['text-input', 'Texto digitado', '18/21 leve'],
  ['text-menu', 'Menu', '18/21 negrito'],
  ['text-button', 'Botão', '16/19 regular'],
  ['text-label', 'Rótulo', '14/16 negrito'],
  ['text-detail', 'Detalhe', '14/16 regular'],
  ['text-caption', 'Legenda', '12/14 regular'],
] as const

const radii = ['rounded-xs', 'rounded-sm', 'rounded-md', 'rounded-lg', 'rounded-xl', 'rounded-pill']
const shadows = ['shadow-sm', 'shadow-md', 'shadow-card', 'shadow-glow']
const themes = [
  { mode: 'dark', label: 'Escuro' },
  { mode: 'light', label: 'Claro' },
] as const

function isBrandToken(token: string): token is BrandTokenName {
  return brandTokenNames.some((name) => name === token)
}

/** Pares de texto e fundo conferidos contra o WCAG AA. */
const contrastPairs: [BrandTokenName, BrandTokenName, string][] = [
  ['content-primary', 'bg-app', 'Texto sobre o fundo'],
  ['content-primary', 'bg-app-end', 'Texto sobre o fim do fundo'],
  ['content-muted', 'bg-app-end', 'Texto discreto sobre o fundo'],
  ['brand-primary', 'bg-app', 'Destaque sobre o fundo'],
  ['brand-primary', 'bg-app-end', 'Destaque sobre o fim do fundo'],
  ['brand-secondary', 'bg-app', 'Secundária sobre o fundo'],
  ['content-on-brand', 'brand-fill', 'Texto do botão preenchido'],
  ['content-on-light', 'bg-light', 'Texto em painel branco'],
]
const contrastFormat = new Intl.NumberFormat('pt-BR', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
})

export function TokenGallery() {
  return (
    <div className="flex flex-col gap-6">
      <Section id="cores" title="Cores">
        {colorGroups.map((group) => (
          <div key={group.title} className="flex flex-col gap-2">
            <h3 className="text-subtitle text-content">{group.title}</h3>
            <ul className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
              {group.items.map(({ token, label }) => (
                <li
                  key={token}
                  className="flex min-w-0 flex-col gap-2 rounded-md bg-surface-raised p-3"
                >
                  <code className="text-caption wrap-anywhere text-content">{label}</code>
                  {isBrandToken(token) ? (
                    <dl className="grid grid-cols-2 gap-2">
                      {themes.map(({ mode, label: themeLabel }) => {
                        const color = sinergiaTokens[mode][token]
                        return (
                          <div key={mode} className="flex min-w-0 flex-col gap-1">
                            <dt className="text-caption text-content-secondary">{themeLabel}</dt>
                            <dd className="flex min-w-0 flex-col gap-1">
                              <span
                                aria-hidden
                                className="h-10 rounded-md border border-line-subtle"
                                style={{ background: color }}
                              />
                              <code className="text-caption wrap-anywhere text-content">
                                {color}
                              </code>
                            </dd>
                          </div>
                        )
                      })}
                    </dl>
                  ) : (
                    <>
                      <span
                        aria-hidden
                        className="h-10 rounded-md border border-line-subtle"
                        style={{ background: `var(--ib-${token})` }}
                      />
                      <span className="text-caption text-content-secondary">
                        Fixa nos dois temas
                      </span>
                    </>
                  )}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </Section>

      <Section id="contraste" title="Contraste (WCAG AA, mínimo 4,5:1)">
        <ul className="grid gap-3 md:grid-cols-2">
          {contrastPairs.map(([fg, bg, label]) => (
            <li key={label} className="flex flex-col gap-2 rounded-md bg-surface-raised p-3">
              <span className="text-detail">{label}</span>
              <dl className="grid grid-cols-2 gap-2">
                {themes.map(({ mode, label: themeLabel }) => {
                  const tokens = sinergiaTokens[mode]
                  const ratio = wcagContrast(tokens[fg], tokens[bg])
                  return (
                    <div key={mode} className="flex flex-col gap-1">
                      <dt
                        className="rounded-sm border border-line-subtle px-2 py-1.5 text-caption"
                        style={{ background: tokens[bg], color: tokens[fg] }}
                      >
                        {themeLabel}
                      </dt>
                      <dd className="text-caption text-content-secondary">
                        {contrastFormat.format(ratio)}:1 ·{' '}
                        {ratio >= AA_TEXT ? 'passa' : 'não passa'}
                      </dd>
                    </div>
                  )
                })}
              </dl>
            </li>
          ))}
        </ul>
      </Section>

      <Section id="tipografia" title="Tipografia">
        <p className="text-body text-content-secondary">{sinergiaBrand.fonts.brand}</p>
        <ul className="flex flex-col gap-3">
          {typeStyles.map(([cls, sample, spec]) => (
            <li key={cls} className="flex flex-wrap items-baseline gap-x-6 gap-y-1">
              <span className={`${cls} min-w-80 text-content`}>{sample}</span>
              <code className="text-caption text-content-muted">
                {cls} · {spec}
              </code>
            </li>
          ))}
        </ul>
      </Section>

      <Section id="formas" title="Raios, sombras e medidas">
        <div className="flex flex-wrap gap-4">
          {radii.map((r) => (
            <div key={r} className="flex flex-col items-center gap-1">
              <span
                className={`size-16 border-2 border-brand-primary bg-brand-primary-subtle ${r}`}
              />
              <code className="text-caption text-content-muted">{r}</code>
            </div>
          ))}
        </div>
        <div className="flex flex-wrap gap-6">
          {shadows.map((s) => (
            <div key={s} className="flex flex-col items-center gap-2">
              <span className={`size-20 rounded-lg bg-surface-raised ${s}`} />
              <code className="text-caption text-content-muted">{s}</code>
            </div>
          ))}
        </div>
        <div className="flex flex-wrap items-end gap-4">
          <span className="flex h-control-md items-center rounded-md border border-brand-primary px-4 text-button text-brand-primary">
            h-control-md · 40
          </span>
          <span className="flex h-control-sm items-center rounded-md border border-brand-primary px-3 text-detail text-brand-primary">
            h-control-sm · 32
          </span>
          <span className="flex h-row items-center border-b border-line-subtle px-3 text-body text-content">
            h-row · 48
          </span>
          <span className="flex h-row-comfortable items-center border-b border-line-subtle px-3 text-body text-content">
            h-row-comfortable · 56
          </span>
        </div>
        <ul className="flex flex-col gap-1 text-detail text-content-secondary">
          <li>
            Popups: <code>max-w-dialog-sm</code> 440 · <code>-md</code> 520 · <code>-lg</code> 640 ·{' '}
            <code>-xl</code> 960
          </li>
          <li>
            Painéis laterais: <code>w-drawer</code> 753 · <code>w-drawer-filter</code> 471 ·
            Mensagem: <code>max-w-toast</code> 420
          </li>
        </ul>
      </Section>
    </div>
  )
}
