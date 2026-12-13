import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { ArrowRight, Move, SquarePen, X } from 'lucide-react'
import type { CSSProperties, ReactNode } from 'react'
import { Link } from 'react-router'
import { ChoicePopover } from '@/components/overlays/ChoicePopover'
import { cn } from '@/lib/cn'
import { areaPath, findArea } from '@/features/portal/areas'
import type { Span, WidgetPlacement } from './layout'
import { WIDGETS } from './widgets/registry'
import type { WidgetProps } from './widgets/widgets'

const SIZES = ['Pequeno', 'Médio', 'Grande'] as const

/** Colunas que o card ocupa em cada tela: 1 até tablet, até 2 no médio, até 3 no grande. */
const COLS: Record<Span, string> = {
  1: 'col-span-1',
  2: 'col-span-1 md:col-span-2',
  3: 'col-span-1 md:col-span-2 xl:col-span-3',
}
const ROWS: Record<Span, string> = { 1: 'row-span-1', 2: 'row-span-2', 3: 'row-span-3' }

const tool =
  'flex size-7 items-center justify-center rounded-md text-content hover:bg-surface-raised focus-visible:outline-2 focus-visible:outline-line-focus'

/**
 * Card da Home. Organizando, ganha à direita a coluna de controles do Figma: tamanho
 * (3 tracinhos), mover, largura (lápis) e tirar (X).
 */
export function WidgetCard({
  item,
  editing,
  onChange,
  onRemove,
  dados,
  children,
}: {
  item: WidgetPlacement
  editing: boolean
  onChange: (next: WidgetPlacement) => void
  onRemove: () => void
  dados?: WidgetProps['dados']
  children: ReactNode
}) {
  const def = WIDGETS[item.id]
  const subtitulo = def.subtitle?.(item.h, dados)
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: item.id, disabled: !editing })
  const area = findArea(def.area)
  const style: CSSProperties = { transform: CSS.Translate.toString(transform), transition }

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        'relative min-h-0',
        COLS[item.w],
        ROWS[item.h],
        isDragging && 'z-20 opacity-80',
      )}
    >
      <section
        aria-labelledby={`card-${item.id}`}
        className={cn(
          'flex h-full flex-col gap-4 overflow-hidden rounded-lg bg-surface p-6 shadow-card',
          editing && 'outline-2 outline-line-subtle outline-dashed',
          isDragging && 'shadow-md',
        )}
      >
        <header className="flex items-center gap-3">
          <h2 id={`card-${item.id}`} className="flex min-w-0 flex-1 items-baseline gap-3">
            <span className="truncate text-subtitle text-brand-primary">{def.title}</span>
            {subtitulo && (
              <span className="truncate text-caption text-content-secondary">{subtitulo}</span>
            )}
          </h2>
          {!editing && area && (
            <Link
              to={areaPath(area)}
              aria-label={`Abrir ${area.label}`}
              className="flex size-8 items-center justify-center rounded-md text-content hover:bg-surface-raised hover:text-brand-primary focus-visible:outline-2 focus-visible:outline-line-focus"
            >
              <ArrowRight aria-hidden className="size-5" />
            </Link>
          )}
        </header>
        <div
          className={cn('@container min-h-0 flex-1', editing && 'pointer-events-none select-none')}
        >
          {children}
        </div>
      </section>

      {editing && (
        <div className="absolute inset-y-0 left-full ml-2 flex w-8 flex-col items-center justify-between py-1">
          <div className="flex flex-col items-center gap-2">
            <div
              role="radiogroup"
              aria-label={`Tamanho do card ${def.title}`}
              className="flex flex-col gap-1"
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
                      'h-2 w-5 rounded-pill border border-content focus-visible:outline-2 focus-visible:outline-line-focus disabled:opacity-30',
                      item.h >= h && 'bg-content',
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
              className={cn(tool, 'cursor-grab touch-none')}
            >
              <Move aria-hidden className="size-4" />
            </button>
          </div>
          <div className="flex flex-col items-center gap-1">
            <ChoicePopover
              title={`Largura do card ${def.title}`}
              options={([1, 2, 3] as const)
                .filter((w) => w <= def.maxW)
                .map((w) => ({ value: String(w), label: w === 1 ? '1 coluna' : `${w} colunas` }))}
              confirmLabel="Aplicar"
              onConfirm={(v) => onChange({ ...item, w: Number(v) as Span })}
            >
              <button
                type="button"
                aria-label={`Mudar a largura do card ${def.title}`}
                className={tool}
              >
                <SquarePen aria-hidden className="size-4" />
              </button>
            </ChoicePopover>
            <button
              type="button"
              aria-label={`Tirar o card ${def.title} da Home`}
              onClick={onRemove}
              className={cn(tool, 'hover:text-danger')}
            >
              <X aria-hidden className="size-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
