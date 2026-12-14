import { ArrowLeftRight } from 'lucide-react'
import {
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
  type RefObject,
} from 'react'
import { useBrand } from '@/theme/BrandContext'
import {
  ANGLED,
  GRADIENT_CHOICES,
  MIN_GAP,
  backgroundColors,
  backgroundCss,
} from '@/theme/brand/background'
import { wcagContrast } from '@/theme/brand/derive'
import {
  backgroundFor,
  gradientSuggestions,
  solidSuggestions,
  tooSimilar,
} from '@/theme/brand/palette'
import type { BrandConfig, GradientType } from '@/theme/brand/schema'
import { gradientLabels } from './labels'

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
 * Tipos de degradê como miniaturas: cada uma já mostra o desenho do degradê, para não
 * confundir com os outros botões do painel.
 */
export function GradientTypePicker({
  value,
  colors,
  onChange,
}: {
  value: GradientType
  colors: string[]
  onChange: (v: GradientType) => void
}) {
  const name = useId()
  const sample = [colors[0], colors[1] ?? colors[0], colors[2] ?? colors[0], colors[3] ?? colors[1]]
  return (
    <div role="radiogroup" aria-label="Tipo de degradê" className="grid grid-cols-5 gap-2">
      {GRADIENT_CHOICES.map((type) => {
        const on = value === type
        return (
          <label key={type} className="group flex cursor-pointer flex-col items-center gap-1">
            <input
              type="radio"
              name={name}
              value={type}
              checked={on}
              onChange={() => onChange(type)}
              className="peer sr-only"
            />
            <span
              aria-hidden
              className={`aspect-square w-full rounded-md border-2 peer-focus-visible:outline-2 peer-focus-visible:outline-line-focus ${
                on
                  ? 'border-brand-primary'
                  : 'border-line-subtle group-hover:border-content-secondary'
              }`}
              style={{ background: backgroundCss(type, 135, sample) }}
            />
            <span
              className={`text-caption ${on ? 'text-brand-primary' : 'text-content-secondary'}`}
            >
              {gradientLabels[type]}
            </span>
          </label>
        )
      })}
    </div>
  )
}

/** Alça arrastável da régua (também anda com as setas do teclado). */
function StopHandle({
  label,
  value,
  min,
  max,
  track,
  onChange,
}: {
  label: string
  value: number
  min: number
  max: number
  track: RefObject<HTMLDivElement | null>
  onChange: (v: number) => void
}) {
  const clamp = (v: number) => Math.round(Math.min(max, Math.max(min, v)))
  const fromPointer = (e: PointerEvent) => {
    const r = track.current?.getBoundingClientRect()
    if (r && r.width > 0) onChange(clamp(((e.clientX - r.left) / r.width) * 100))
  }
  const onKey = (e: KeyboardEvent) => {
    const step = e.shiftKey ? 10 : 1
    if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') onChange(clamp(value - step))
    else if (e.key === 'ArrowRight' || e.key === 'ArrowUp') onChange(clamp(value + step))
    else return
    e.preventDefault()
  }
  return (
    <span
      role="slider"
      tabIndex={0}
      aria-label={label}
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuenow={value}
      aria-valuetext={`${value}%`}
      onKeyDown={onKey}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId)
        fromPointer(e)
      }}
      onPointerMove={(e) => {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) fromPointer(e)
      }}
      className="absolute top-1/2 size-5 -translate-1/2 cursor-ew-resize touch-none rounded-full border-2 border-content bg-app shadow-card focus-visible:outline-2 focus-visible:outline-line-focus"
      style={{ left: `${value}%` }}
    />
  )
}

/** Régua do degradê linear: arraste as alças para dizer onde a transição começa e termina. */
function StopsRuler({
  colors,
  stops,
  onChange,
  label,
}: {
  colors: string[]
  stops: readonly [number, number]
  onChange: (v: [number, number]) => void
  label: string
}) {
  const track = useRef<HTMLDivElement>(null)
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-label text-content">
        {label}: {stops[0]}% a {stops[1]}%
      </span>
      <div ref={track} className="relative mx-2.5 h-5">
        <div
          aria-hidden
          className="absolute inset-x-0 top-1/2 h-4 -translate-y-1/2 rounded-pill border border-line-subtle"
          style={{ background: backgroundCss('linear', 90, colors, stops) }}
        />
        <StopHandle
          label="Início da transição"
          value={stops[0]}
          min={0}
          max={stops[1] - MIN_GAP}
          track={track}
          onChange={(v) => onChange([v, stops[1]])}
        />
        <StopHandle
          label="Fim da transição"
          value={stops[1]}
          min={stops[0] + MIN_GAP}
          max={100}
          track={track}
          onChange={(v) => onChange([stops[0], v])}
        />
      </div>
    </div>
  )
}

/**
 * Paleta de sugestões para as cores do degradê: escolha onde aplicar (cor inicial, final
 * ou ponto da malha) e clique na cor.
 */
function GradientPalette({
  targets,
  colors,
  palette,
  onPick,
}: {
  targets: string[]
  colors: string[]
  palette: string[]
  onPick: (index: number, color: string) => void
}) {
  const [picked, setTarget] = useState(0)
  // Ao trocar de malha (4 pontos) para degradê (2 cores), não aponta para um ponto que sumiu.
  const target = Math.min(picked, targets.length - 1)
  if (palette.length === 0) return null
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-caption text-content-secondary">
        Sugestões que combinam com as suas cores
      </span>
      <div role="group" aria-label="Aplicar a sugestão em" className="flex flex-wrap gap-1.5">
        {targets.map((t, i) => (
          <button
            key={t}
            type="button"
            aria-pressed={target === i}
            onClick={() => setTarget(i)}
            className={`rounded-pill border px-2 py-0.5 text-caption focus-visible:outline-2 focus-visible:outline-line-focus ${
              target === i
                ? 'border-brand-fill bg-brand-fill text-on-brand'
                : 'border-line-subtle text-content'
            }`}
          >
            {t}
          </button>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        {palette.map((c) => (
          <button
            key={c}
            type="button"
            aria-label={`Usar ${c} em ${targets[target].toLowerCase()}`}
            aria-pressed={colors[target] === c}
            title={c}
            onClick={() => onPick(target, c)}
            className={`size-8 rounded-md border-2 focus-visible:outline-2 focus-visible:outline-line-focus ${
              colors[target] === c ? 'border-brand-primary' : 'border-line-subtle'
            }`}
            style={{ background: c }}
          />
        ))}
      </div>
    </div>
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
  const { style, gradient, angle, stops } = brand.background

  const setColor = (i: number, v: string) =>
    set((b) => {
      const next = [...colors]
      next[i] = v
      return { ...b, id: 'personalizada', background: { ...b.background, colors: next } }
    })
  // Troca a cor inicial pela final; as alças da régua ficam onde estão.
  const swap = () =>
    set((b) => ({
      ...b,
      id: 'personalizada',
      background: { ...b.background, colors: [colors[1], colors[0], ...colors.slice(2)] },
    }))
  const setStops = (v: [number, number]) =>
    set((b) => ({ ...b, id: 'personalizada', background: { ...b.background, stops: v } }))
  const setAngle = (v: number) =>
    set((b) => ({ ...b, id: 'personalizada', background: { ...b.background, angle: v } }))

  const { primary } = brand.colors
  const secondary = brand.colors.secondary ?? primary
  const shown = colors.slice(0, style === 'solid' ? 1 : gradient === 'mesh' ? 4 : 2)
  const suggestions = solidSuggestions(primary, secondary)
  const clash = shown.some((c) => tooSimilar(c, primary) || tooSimilar(c, secondary))
  const fix = () =>
    set((b) => ({
      ...b,
      id: 'personalizada',
      background: {
        ...b.background,
        colors:
          style === 'solid'
            ? [suggestions[0] ?? backgroundFor({ primary, secondary })[0]]
            : backgroundFor({ primary, secondary }),
      },
    }))

  const hardToRead = shown.some((c) => wcagContrast(tokens['content-primary'], c) < 3)
  const warning = (
    <>
      {clash && (
        <div role="alert" className="flex flex-col gap-2 text-detail text-warning">
          <p>
            O fundo está igual ou muito parecido com a cor principal ou a secundária. Cartões,
            botões e gráficos vão se misturar a ele.
          </p>
          <button
            type="button"
            onClick={fix}
            className="w-fit rounded-pill border border-warning px-3 py-1 text-detail hover:bg-surface-raised focus-visible:outline-2 focus-visible:outline-line-focus"
          >
            Corrigir com uma cor que combine
          </button>
        </div>
      )}
      {!clash && hardToRead && (
        <p className="text-detail text-warning">
          O texto fica difícil de ler neste fundo. Escolha um tom mais escuro ou mude a cor do texto
          em Cores.
        </p>
      )}
    </>
  )

  if (style === 'solid') {
    return (
      <>
        <Swatch label="Cor do fundo" value={colors[0]} onChange={(v) => setColor(0, v)} />
        {suggestions.length > 0 && (
          <div className="flex flex-col gap-1.5">
            <span className="text-caption text-content-secondary">
              Sugestões que combinam com as suas cores
            </span>
            <div className="flex flex-wrap gap-2">
              {suggestions.map((c) => (
                <button
                  key={c}
                  type="button"
                  aria-label={`Usar ${c} no fundo`}
                  aria-pressed={colors[0] === c}
                  title={c}
                  onClick={() => setColor(0, c)}
                  className={`size-8 rounded-md border-2 focus-visible:outline-2 focus-visible:outline-line-focus ${
                    colors[0] === c ? 'border-brand-primary' : 'border-line-subtle'
                  }`}
                  style={{ background: c }}
                />
              ))}
            </div>
          </div>
        )}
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
        <GradientPalette
          targets={['Ponto 1', 'Ponto 2', 'Ponto 3', 'Ponto 4']}
          colors={colors}
          palette={gradientSuggestions(primary, secondary)}
          onPick={setColor}
        />
        {warning}
      </>
    )
  }

  return (
    <>
      {/* Régua: do início (esquerda) ao fim (direita) */}
      <div className="flex flex-col gap-2">
        {gradient !== 'repeating' ? (
          <StopsRuler
            colors={colors}
            stops={stops}
            onChange={setStops}
            label={gradient === 'linear' ? 'Limites' : 'Tamanho do centro'}
          />
        ) : (
          <div
            aria-hidden
            className="h-4 rounded-pill border border-line-subtle"
            style={{ background: backgroundCss('linear', 90, colors) }}
          />
        )}
        <div className="flex justify-between">
          <Swatch label="Cor inicial" value={colors[0]} onChange={(v) => setColor(0, v)} />
          <button
            type="button"
            aria-label="Inverter cores"
            title="Inverter cores"
            onClick={swap}
            className="grid size-8 place-items-center self-center rounded-full border border-line-subtle text-content-secondary hover:border-brand-primary hover:text-brand-primary focus-visible:outline-2 focus-visible:outline-line-focus"
          >
            <ArrowLeftRight aria-hidden className="size-4" />
          </button>
          <Swatch label="Cor final" value={colors[1]} onChange={(v) => setColor(1, v)} />
        </div>
      </div>
      <GradientPalette
        targets={['Cor inicial', 'Cor final']}
        colors={colors}
        palette={gradientSuggestions(primary, secondary)}
        onPick={setColor}
      />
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
