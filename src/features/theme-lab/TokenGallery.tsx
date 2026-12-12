import type { ReactNode } from 'react'
import { useBrand } from '@/theme/BrandContext'
import { AA_TEXT, wcagContrast, type BrandTokenName } from '@/theme/brand/derive'

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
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
      { token: 'content-on-brand', label: 'on-brand' },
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
    title: 'Feedback (iguais em todas as marcas)',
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
  ['text-page-title', 'Título da página', '30/35 regular (no banco: 24/30)'],
  ['text-section-title', 'Título de seção', '30/35 negrito'],
  ['text-modal-title', 'Título do modal', '28/33 regular'],
  ['text-title', 'Título do widget', '24/28 regular'],
  ['text-subtitle', 'Subtítulo', '18/21 médio'],
  ['text-body', 'Corpo do texto', '18/21 regular (no banco: 16/22)'],
  ['text-input', 'Texto digitado', '18/21 leve'],
  ['text-menu', 'Menu', '18/21 negrito'],
  ['text-button', 'Botão', '16/19 regular'],
  ['text-label', 'Rótulo', '14/16 negrito'],
  ['text-detail', 'Detalhe', '14/16 regular'],
  ['text-caption', 'Legenda', '12/14 regular'],
] as const

const radii = ['rounded-xs', 'rounded-sm', 'rounded-md', 'rounded-lg', 'rounded-xl', 'rounded-pill']
const shadows = ['shadow-sm', 'shadow-md', 'shadow-card', 'shadow-glow']

/** Pares de texto e fundo conferidos contra o WCAG AA. */
const contrastPairs: [BrandTokenName, BrandTokenName, string][] = [
  ['content-primary', 'bg-app', 'Texto sobre o fundo'],
  ['content-primary', 'bg-app-end', 'Texto sobre o fim do fundo'],
  ['content-muted', 'bg-app-end', 'Texto apagado sobre o fundo'],
  ['brand-primary', 'bg-app', 'Destaque sobre o fundo'],
  ['brand-primary', 'bg-app-end', 'Destaque sobre o fim do fundo'],
  ['brand-secondary', 'bg-app', 'Secundária sobre o fundo'],
  ['content-on-brand', 'brand-fill', 'Texto do botão preenchido'],
  ['content-on-light', 'bg-light', 'Texto em painel branco'],
]

export function TokenGallery() {
  const { tokens } = useBrand()

  return (
    <div className="flex flex-col gap-6">
      <Section id="cores" title="Cores">
        {colorGroups.map((group) => (
          <div key={group.title} className="flex flex-col gap-2">
            <h3 className="text-subtitle text-content">{group.title}</h3>
            <ul className="grid grid-cols-2 gap-3 md:grid-cols-4 xl:grid-cols-6">
              {group.items.map(({ token, label }) => (
                <li key={token} className="flex flex-col gap-1">
                  <span
                    className="h-14 rounded-md border border-line-subtle"
                    style={{ background: `var(--ib-${token})` }}
                  />
                  <code className="text-caption text-content">{label}</code>
                  <code className="text-caption text-content-muted">
                    {tokens[token as BrandTokenName] ?? 'fixa'}
                  </code>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </Section>

      <Section id="contraste" title="Contraste (WCAG AA, mínimo 4,5:1)">
        <ul className="grid gap-2 md:grid-cols-2">
          {contrastPairs.map(([fg, bg, label]) => {
            const ratio = wcagContrast(tokens[fg], tokens[bg])
            const ok = ratio >= AA_TEXT
            return (
              <li
                key={label}
                className="flex items-center justify-between gap-3 rounded-md p-3"
                style={{ background: `var(--ib-${bg})`, color: `var(--ib-${fg})` }}
              >
                <span className="text-detail">{label}</span>
                <span
                  className={`rounded-pill px-2 text-caption font-bold ${ok ? 'bg-success' : 'bg-danger'} text-content-on-light`}
                >
                  {ratio.toFixed(1)}:1 {ok ? 'passa' : 'não passa'}
                </span>
              </li>
            )
          })}
        </ul>
      </Section>

      <Section id="tipografia" title="Tipografia">
        <ul className="flex flex-col gap-3">
          {typeStyles.map(([cls, sample, spec]) => (
            <li key={cls} className="flex flex-wrap items-baseline gap-x-6 gap-y-1">
              <span className={`${cls} min-w-80 text-content`}>{sample}</span>
              <code className="text-caption text-content-muted">
                {cls} · {spec}
              </code>
            </li>
          ))}
          <li className="flex flex-wrap items-baseline gap-x-6">
            <span className="min-w-80 font-brand text-section-title text-content">
              Fonte da marca
            </span>
            <code className="text-caption text-content-muted">font-brand</code>
          </li>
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
