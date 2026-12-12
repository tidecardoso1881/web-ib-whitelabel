import { Lock, Settings2 } from 'lucide-react'
import { useState, type ComponentType, type SVGProps } from 'react'
import { useNavigate } from 'react-router'
import { Button } from '@/components/actions/Button'
import { Checkbox } from '@/components/controls/Checkbox'
import { Sheet } from '@/components/overlays/Sheet'
import { useRotaLiberada } from '@/config/useRecurso'
import { ShortcutTile, ShortcutTileDaRota } from './ShortcutTile'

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

function load(key: string, all: string[]) {
  try {
    const saved = JSON.parse(localStorage.getItem(key) ?? 'null')
    if (Array.isArray(saved)) return all.filter((id) => saved.includes(id))
  } catch {
    // valor estranho: volta a mostrar todos
  }
  return all
}

/**
 * Faixa de atalhos no topo de cada área: entrada rápida às tarefas mais usadas. O último
 * bloco, "Organizar atalhos", deixa a pessoa escolher quais aparecem (guardado no navegador).
 */
export function ShortcutStrip({
  label,
  items,
  storageKey,
}: {
  /** Nome da faixa para o leitor de tela, ex.: "Atalhos de Pix". */
  label: string
  items: Shortcut[]
  storageKey: string
}) {
  const navigate = useNavigate()
  const all = items.map((i) => i.id)
  const [shown, setShown] = useState(() => load(storageKey, all))
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState<string[]>(shown)

  const save = () => {
    const next = all.filter((id) => draft.includes(id))
    setShown(next)
    try {
      localStorage.setItem(storageKey, JSON.stringify(next))
    } catch {
      // sem armazenamento: vale só nesta visita
    }
    setOpen(false)
  }

  return (
    <>
      <ul aria-label={label} className="flex flex-wrap gap-3">
        {items
          .filter((i) => shown.includes(i.id))
          .map((i) => (
            <li key={i.id} className="relative">
              <ShortcutTileDaRota
                to={i.to}
                icon={i.icon}
                shape="wide"
                onClick={() => navigate(i.to)}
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
        <li>
          <ShortcutTile
            icon={Settings2}
            shape="wide"
            className="h-26 w-36"
            onClick={() => {
              setDraft(shown)
              setOpen(true)
            }}
          >
            Organizar atalhos
          </ShortcutTile>
        </li>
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
        <ul className="flex flex-col gap-3">
          {items.map((i) => (
            <li key={i.id}>
              <Checkbox
                label={<NomeDoAtalho atalho={i} />}
                checked={draft.includes(i.id)}
                onCheckedChange={(c) =>
                  setDraft((d) => (c ? [...d, i.id] : d.filter((x) => x !== i.id)))
                }
              />
            </li>
          ))}
        </ul>
      </Sheet>
    </>
  )
}

/** Nome do atalho na lista "Organizar atalhos": com cadeado quando o recurso está bloqueado. */
function NomeDoAtalho({ atalho }: { atalho: Shortcut }) {
  const liberado = useRotaLiberada(atalho.to)
  return (
    <span className="inline-flex items-center gap-2">
      {atalho.label}
      {!liberado && (
        <>
          <Lock aria-hidden className="size-4 text-content-secondary" />
          <span className="sr-only">(bloqueado na demonstração)</span>
        </>
      )}
    </span>
  )
}
