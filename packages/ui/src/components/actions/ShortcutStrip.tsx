import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  closestCenter,
  useSensor,
  useSensors,
  type Announcements,
  type DragEndEvent,
} from '@dnd-kit/core'
import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { ArrowDown, ArrowUp, GripVertical, Lock, RotateCcw, Settings2 } from 'lucide-react'
import { useContext, useState, type ComponentType, type SVGProps } from 'react'
import { useNavigate } from 'react-router'
import { Button } from '@ib/ui/actions/Button'
import { Checkbox } from '@ib/ui/controls/Checkbox'
import { Sheet } from '@ib/ui/overlays/Sheet'
import { cn } from '@ib/ui/lib/cn'
import { NavegacaoContext } from '../navigation/NavegacaoContext'
import { IconButton } from './IconButton'
import { ShortcutTile, ShortcutTileDaRota } from './ShortcutTile'
import {
  alternarVisivel,
  estadoPadrao,
  lerAtalhos,
  mover,
  serializarAtalhos,
  visiveis,
  type EstadoAtalhos,
} from './shortcutOrder'

export interface Shortcut {
  id: string
  label: string
  icon: ComponentType<SVGProps<SVGSVGElement>>
  to: string
  /** Mostra o selo "Novidade". */
  isNew?: boolean
  /** Número na bolinha do canto (ex.: aprovações pendentes). 0 ou vazio esconde. */
  count?: number
  /** Como o leitor de tela fala o número, ex.: "15 pendentes". */
  countLabel?: string
}

/**
 * Faixa de atalhos no topo de cada área: entrada rápida às tarefas mais usadas. O último
 * bloco, "Organizar atalhos", deixa a pessoa escolher quais aparecem e em que ordem (guardado no
 * navegador). Sem nada salvo, todos aparecem na ordem de `items`.
 */
export function ShortcutStrip({
  label,
  items: allItems,
  storageKey,
}: {
  /** Nome da faixa para o leitor de tela, ex.: "Atalhos de Pix". */
  label: string
  items: Shortcut[]
  storageKey: string
}) {
  const navigate = useNavigate()
  const { previa } = useContext(NavegacaoContext)
  const items = previa ? allItems.filter(({ to }) => previa.incluiAtalho(to)) : allItems
  const padrao = items.map((i) => i.id)
  const [estado, setEstado] = useState(() => lerEstado(storageKey, padrao, Boolean(previa)))
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState<EstadoAtalhos>(estado)
  const [anuncio, setAnuncio] = useState('')
  // A mesma faixa pode ser reaproveitada por outra área (ex.: /banco/em-breve/:area):
  // ao trocar a chave, relê o que foi salvo para a área nova.
  const [chaveLida, setChaveLida] = useState(storageKey)
  if (chaveLida !== storageKey) {
    const lido = lerEstado(storageKey, padrao, Boolean(previa))
    setChaveLida(storageKey)
    setEstado(lido)
    setDraft(lido)
    setAnuncio('')
    setOpen(false)
  }
  const porId = new Map(items.map((i) => [i.id, i]))
  const nome = (id: string) => porId.get(id)?.label ?? id

  const save = () => {
    setEstado(draft)
    try {
      localStorage.setItem(storageKey, serializarAtalhos(draft))
    } catch {
      // sem armazenamento: vale só nesta visita
    }
    setOpen(false)
  }

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )
  const posicao = (id: string | number) =>
    `${draft.ordem.indexOf(String(id)) + 1} de ${draft.ordem.length}`
  const announcements: Announcements = {
    onDragStart: ({ active }) =>
      `Atalho ${nome(String(active.id))} pego. Posição ${posicao(active.id)}.`,
    onDragOver: ({ active, over }) =>
      over ? `Atalho ${nome(String(active.id))} sobre a posição ${posicao(over.id)}.` : undefined,
    onDragEnd: ({ active, over }) =>
      over
        ? `Atalho ${nome(String(active.id))} solto na posição ${posicao(over.id)}.`
        : `Atalho ${nome(String(active.id))} solto.`,
    onDragCancel: ({ active }) =>
      `Mover cancelado. O atalho ${nome(String(active.id))} voltou ao lugar.`,
  }
  const aoSoltar = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return
    setDraft((d) => mover(d, String(active.id), d.ordem.indexOf(String(over.id))))
  }
  const moverPorBotao = (id: string, passo: -1 | 1) => {
    const para = draft.ordem.indexOf(id) + passo
    if (para < 0 || para >= draft.ordem.length) return
    setDraft(mover(draft, id, para))
    setAnuncio(`${nome(id)} movido para a posição ${para + 1} de ${draft.ordem.length}`)
  }

  return (
    <>
      <ul aria-label={label} className="flex flex-wrap gap-3">
        {visiveis(estado)
          .flatMap((id) => porId.get(id) ?? [])
          .map((i) => (
            <li key={i.id} className="relative">
              <ShortcutTileDaRota
                to={i.to}
                icon={i.icon}
                shape="wide"
                onClick={() => navigate(i.to)}
                data-preview-shortcut={previa ? i.to : undefined}
                className="h-26 w-36"
                aria-label={i.count && i.countLabel ? `${i.label}, ${i.countLabel}` : undefined}
              >
                {i.label}
                {i.isNew && <span className="sr-only"> (novidade)</span>}
              </ShortcutTileDaRota>
              {i.isNew && (
                <span
                  aria-hidden
                  className="absolute top-2 right-2 rounded-pill bg-brand-fill px-2 text-caption font-bold text-on-brand"
                >
                  Novidade
                </span>
              )}
              {i.count ? (
                <span
                  aria-hidden
                  className="absolute -top-2 -right-2 flex h-6 min-w-6 items-center justify-center rounded-full bg-brand-fill px-1.5 text-caption font-bold text-on-brand"
                >
                  {i.count}
                </span>
              ) : null}
            </li>
          ))}
        {!previa && (
          <li>
            <ShortcutTile
              icon={Settings2}
              shape="wide"
              className="h-26 w-36"
              onClick={() => {
                setDraft(estado)
                setAnuncio('')
                setOpen(true)
              }}
            >
              Organizar atalhos
            </ShortcutTile>
          </li>
        )}
      </ul>
      <Sheet
        open={open}
        onOpenChange={setOpen}
        title="Organizar atalhos"
        size="sm"
        description="Escolha os atalhos que aparecem no topo desta área"
        footer={
          <>
            <Button variant="secondary" onClick={() => setOpen(false)}>
              Cancelar
            </Button>
            <Button onClick={save}>Salvar</Button>
          </>
        }
      >
        <div className="flex flex-col gap-4">
          <div className="flex items-center justify-between gap-3">
            <p className="text-detail text-content-secondary">
              Marque o que aparece e arraste para mudar a ordem.
            </p>
            <Button
              variant="ghost"
              size="sm"
              icon={RotateCcw}
              onClick={() => {
                setDraft(estadoPadrao(padrao))
                setAnuncio('Atalhos na ordem e na visibilidade padrão')
              }}
            >
              Restaurar padrão
            </Button>
          </div>
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={aoSoltar}
            accessibility={{ announcements }}
          >
            <SortableContext items={draft.ordem} strategy={verticalListSortingStrategy}>
              <ul className="flex flex-col gap-2">
                {draft.ordem.flatMap((id, indice) => {
                  const atalho = porId.get(id)
                  if (!atalho) return []
                  return (
                    <LinhaDoAtalho
                      key={id}
                      atalho={atalho}
                      visivel={!draft.ocultos.includes(id)}
                      primeiro={indice === 0}
                      ultimo={indice === draft.ordem.length - 1}
                      onVisivel={(mostrar) => setDraft((d) => alternarVisivel(d, id, mostrar))}
                      onMover={(passo) => moverPorBotao(id, passo)}
                    />
                  )
                })}
              </ul>
            </SortableContext>
          </DndContext>
          <p role="status" aria-live="polite" aria-label="Posição dos atalhos" className="sr-only">
            {anuncio}
          </p>
        </div>
      </Sheet>
    </>
  )
}

/** Nome do atalho na lista "Organizar atalhos": com cadeado quando o recurso está bloqueado. */
function NomeDoAtalho({ atalho }: { atalho: Shortcut }) {
  const { rotaLiberada } = useContext(NavegacaoContext)
  return (
    <span className="inline-flex items-center gap-2">
      {atalho.label}
      {!rotaLiberada(atalho.to) && (
        <>
          <Lock aria-hidden className="size-4 text-content-secondary" />
          <span className="sr-only">(bloqueado na demonstração)</span>
        </>
      )}
    </span>
  )
}

function lerEstado(chave: string, padrao: string[], previa: boolean): EstadoAtalhos {
  if (previa) return estadoPadrao(padrao)
  try {
    return lerAtalhos(localStorage.getItem(chave), padrao)
  } catch {
    return estadoPadrao(padrao)
  }
}

/** Uma linha de "Organizar atalhos": alça de arrastar, caixa de mostrar e botões de mover. */
function LinhaDoAtalho({
  atalho,
  visivel,
  primeiro,
  ultimo,
  onVisivel,
  onMover,
}: {
  atalho: Shortcut
  visivel: boolean
  primeiro: boolean
  ultimo: boolean
  onVisivel: (mostrar: boolean) => void
  onMover: (passo: -1 | 1) => void
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: atalho.id })
  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={cn(
        'flex items-center gap-2 rounded-md bg-surface px-2 py-1.5',
        isDragging && 'relative z-10 shadow-md',
      )}
    >
      <IconButton
        ref={setActivatorNodeRef}
        icon={GripVertical}
        label={`Arrastar ${atalho.label}`}
        variant="plain"
        labelSide="right"
        className="cursor-grab touch-none"
        {...attributes}
        {...listeners}
      />
      <div className="min-w-0 flex-1">
        <Checkbox
          label={<NomeDoAtalho atalho={atalho} />}
          checked={visivel}
          onCheckedChange={onVisivel}
        />
      </div>
      <IconButton
        icon={ArrowUp}
        label={`Mover ${atalho.label} para cima`}
        variant="plain"
        labelSide="left"
        disabled={primeiro}
        onClick={() => onMover(-1)}
      />
      <IconButton
        icon={ArrowDown}
        label={`Mover ${atalho.label} para baixo`}
        variant="plain"
        labelSide="left"
        disabled={ultimo}
        onClick={() => onMover(1)}
      />
    </li>
  )
}
