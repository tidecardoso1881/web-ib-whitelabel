import { useId } from 'react'
import { useBrand } from '@/theme/BrandContext'
import { ANGLED, backgroundColors, backgroundCss } from '@/theme/brand/background'
import { wcagContrast } from '@/theme/brand/derive'
import type { BrandConfig } from '@/theme/brand/schema'

/** Bolinha de cor que abre o seletor do sistema. */
function Swatch({
  label,
  value,
  onChange,
  className,
}: {
  label: string
  value: string
  onChange: (v: string) => void
  className?: string
}) {
  return (
    <label className={`flex flex-col items-center gap-1 ${className ?? ''}`}>
      <input
        type="color"
        aria-label={label}
        value={value}
        onChange={(e) => onChange(e.target.value.toUpperCase())}
        className="size-9 cursor-pointer rounded-full border-2 border-content bg-transparent shadow-card"
      />
      <span className="text-caption text-content-secondary">{label}</span>
      <code className="text-caption text-content-secondary">{value}</code>
    </label>
  )
}

/** Mostrador do ângulo: um círculo com a seta apontando a direção do degradê. */
function AngleDial({ angle }: { angle: number }) {
  return (
    <svg viewBox="0 0 40 40" aria-hidden className="size-10 shrink-0">
      <circle cx="20" cy="20" r="18" className="fill-surface stroke-line-subtle" strokeWidth="2" />
      <g transform={`rotate(${angle} 20 20)`}>
        <line x1="20" y1="20" x2="20" y2="6" className="stroke-brand-primary" strokeWidth="3" />
        <path d="M14 10 20 3 26 10Z" className="fill-brand-primary" />
      </g>
      <circle cx="20" cy="20" r="2.5" className="fill-content" />
    </svg>
  )
}

/**
 * Cores e forma do fundo, conforme o tipo escolhido: cor sólida mostra uma cor; degradê
 * mostra a régua com início e fim (malha: 4 pontos) e, quando usa, a direção em graus.
 */
export function BackgroundEditor({
  set,
}: {
  set: (change: (b: BrandConfig) => BrandConfig) => void
}) {
  const { brand, tokens } = useBrand()
  const angleId = useId()
  const colors = backgroundColors(brand, { start: tokens['bg-app'], end: tokens['bg-app-end'] })
  const { style, gradient, angle } = brand.background

  const setColor = (i: number, v: string) =>
    set((b) => {
      const next = [...colors]
      next[i] = v
      return { ...b, id: 'personalizada', background: { ...b.background, colors: next } }
    })
  const setAngle = (v: number) =>
    set((b) => ({ ...b, id: 'personalizada', background: { ...b.background, angle: v } }))

  const hardToRead = colors.some((c) => wcagContrast(tokens['content-primary'], c) < 3)
  const warning = hardToRead && (
    <p className="text-detail text-warning">
      O texto pode ficar difícil de ler neste fundo. Escolha um tom mais escuro ou troque o tema.
    </p>
  )

  if (style === 'solid') {
    return (
      <>
        <Swatch label="Cor do fundo" value={colors[0]} onChange={(v) => setColor(0, v)} />
        {warning}
      </>
    )
  }

  if (gradient === 'mesh') {
    return (
      <>
        <div
          aria-hidden
          className="h-16 rounded-md border border-line-subtle"
          style={{ background: backgroundCss('mesh', angle, colors) }}
        />
        <div className="grid grid-cols-4 gap-2">
          {colors.map((c, i) => (
            <Swatch key={i} label={`Ponto ${i + 1}`} value={c} onChange={(v) => setColor(i, v)} />
          ))}
        </div>
        {warning}
      </>
    )
  }

  return (
    <>
      {/* Régua: do início (esquerda) ao fim (direita) */}
      <div className="flex flex-col gap-2">
        <div
          aria-hidden
          className="h-4 rounded-pill border border-line-subtle"
          style={{ background: backgroundCss('linear', 90, colors) }}
        />
        <div className="flex justify-between">
          <Swatch label="Cor inicial" value={colors[0]} onChange={(v) => setColor(0, v)} />
          <Swatch label="Cor final" value={colors[1]} onChange={(v) => setColor(1, v)} />
        </div>
      </div>
      {ANGLED.includes(gradient) && (
        <div className="flex flex-col gap-1.5">
          <label htmlFor={angleId} className="text-label text-content">
            Direção: {angle}°
          </label>
          <div className="flex items-center gap-3">
            <AngleDial angle={angle} />
            <input
              id={angleId}
              type="range"
              min={0}
              max={359}
              value={angle}
              onChange={(e) => setAngle(Number(e.target.value))}
              className="flex-1 accent-brand-primary"
            />
          </div>
        </div>
      )}
      {warning}
    </>
  )
}
