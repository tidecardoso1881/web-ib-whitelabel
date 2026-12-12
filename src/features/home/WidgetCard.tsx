import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { ArrowRight, GripVertical, X } from 'lucide-react'
import {
  useRef,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
} from 'react'
import { Link } from 'react-router'
import { cn } from '@/lib/cn'
import { areaPath, findArea } from '@/features/portal/areas'
import type { Span, WidgetPlacement } from './layout'
import { WIDGETS } from './widgets/registry'

const SIZES = ['Pequeno', 'Médio', 'Grande'] as const

/** Colunas que o card ocupa em cada tela: 1 até tablet, até 2 no médio, até 3 no grande. */
const COLS: Record<Span, string> = {
  1: 'col-span-1',
  2: 'col-span-1 md:col-span-2',
  3: 'col-span-1 md:col-span-2 xl:col-span-3',
}
const ROWS: Record<Span, string> = { 1: 'row-span-1', 2: 'row-span-2', 3: 'row-span-3' }

const clampSpan = (v: number, max: number) => Math.min(max, Math.max(1, v)) as Span

/**
 * Card da Home. Fora do modo de organizar é só o card; organizando, ganha no canto os
 * controles do Figma: mover (alça), tamanho (3 tracinhos), largura (borda direita) e X.
 */
export function WidgetCard({
  item,
  editing,
  onChange,
  onRemove,
  children,
}: {
  item: WidgetPlacement
  editing: boolean
  onChange: (next: WidgetPlacement) => void
  onRemove: () => void
  children: ReactNode
}) {
  const def = WIDGETS[item.id]
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: item.id, disabled: !editing })
  const cardRef = useRef<HTMLElement | null>(null)
  const area = findArea(def.area)

  const style: CSSProperties = { transform: CSS.Translate.toString(transform), transition }

  // Largura: arrastar a borda direita encaixa em colunas inteiras; setas mudam 1 coluna.
  const drag = useRef<{ x: number; w: number; col: number } | null>(null)
  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    const el = cardRef.current
    if (!el) return
    const shown = Number(getComputedStyle(el).gridColumnEnd.replace('span ', '')) || item.w
    drag.current = { x: e.clientX, w: item.w, col: el.offsetWidth / shown }
    e.currentTarget.setPointerCapture(e.pointerId)
  }
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current
    if (!d || d.col <= 0) return
    const next = clampSpan(d.w + Math.round((e.clientX - d.x) / d.col), def.maxW)
    if (next !== item.w) onChange({ ...item, w: next })
  }
  const onWidthKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const step =
      e.key === 'ArrowRight' || e.key === 'ArrowUp'
        ? 1
        : e.key === 'ArrowLeft' || e.key === 'ArrowDown'
          ? -1
          : 0
    if (!step) return
    e.preventDefault()
    onChange({ ...item, w: clampSpan(item.w + step, def.maxW) })
  }

  return (
    <section
      ref={(el) => {
        setNodeRef(el)
        cardRef.current = el
      }}
      style={style}
      aria-labelledby={`card-${item.id}`}
      className={cn(
        'relative flex min-h-0 flex-col gap-3 overflow-hidden rounded-lg bg-surface p-5 shadow-card',
        COLS[item.w],
        ROWS[item.h],
        editing && 'outline-2 outline-line-subtle outline-dashed',
        isDragging && 'z-20 opacity-80 shadow-md',
      )}
    >
      <header className="flex items-center gap-2">
        <h2
          id={`card-${item.id}`}
          className="min-w-0 flex-1 truncate text-subtitle text-brand-primary"
        >
          {def.title}
        </h2>
        {editing ? (
          <div className="flex items-center gap-1">
            <div
              role="radiogroup"
              aria-label={`Tamanho do card ${def.title}`}
              className="flex flex-col gap-0.5 px-1"
            >
              {SIZES.map((label, i) => {
                const h = (i + 1) as Span
                const allowed = h >= def.minH && h <= def.maxH
                return (
                  <button
                    key={label}
                    type="button"
                    role="radio"
                    aria-checked={item.h === h}
                    aria-label={label}
                    disabled={!allowed}
                    title={label}
                    onClick={() => onChange({ ...item, h })}
                    className={cn(
                      'h-1 w-5 rounded-pill focus-visible:outline-2 focus-visible:outline-line-focus disabled:opacity-30',
                      item.h >= h ? 'bg-brand-primary' : 'bg-surface-raised',
                    )}
                  />
                )
              })}
            </div>
            <button
              type="button"
              ref={setActivatorNodeRef}
              {...attributes}
              {...listeners}
              aria-label={`Mover o card ${def.title}`}
              aria-roledescription="alça de mover"
              className="flex size-8 cursor-grab touch-none items-center justify-center rounded-md text-content hover:bg-surface-raised focus-visible:outline-2 focus-visible:outline-line-focus"
            >
              <GripVertical aria-hidden className="size-4" />
            </button>
            <button
              type="button"
              aria-label={`Tirar o card ${def.title} da Home`}
              onClick={onRemove}
              className="flex size-8 items-center justify-center rounded-md text-content hover:bg-surface-raised hover:text-danger focus-visible:outline-2 focus-visible:outline-line-focus"
            >
              <X aria-hidden className="size-4" />
            </button>
          </div>
        ) : (
          area && (
            <Link
              to={areaPath(area)}
              aria-label={`Abrir ${area.label}`}
              className="flex size-8 items-center justify-center rounded-md text-content hover:bg-surface-raised hover:text-brand-primary focus-visible:outline-2 focus-visible:outline-line-focus"
            >
              <ArrowRight aria-hidden className="size-4" />
            </Link>
          )
        )}
      </header>
      <div className={cn('min-h-0 flex-1', editing && 'pointer-events-none select-none')}>
        {children}
      </div>
      {editing && (
        <div
          role="slider"
          tabIndex={0}
          aria-label={`Largura do card ${def.title}, em colunas`}
          aria-valuemin={1}
          aria-valuemax={def.maxW}
          aria-valuenow={item.w}
          onKeyDown={onWidthKey}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={() => (drag.current = null)}
          className="absolute inset-y-4 right-0 w-2 cursor-ew-resize touch-none rounded-pill bg-brand-primary opacity-40 hover:opacity-100 focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-line-focus"
        />
      )}
    </section>
  )
}
