import { Funnel, X } from 'lucide-react'
import { Button } from '@/components/actions/Button'
import { Accordion, type AccordionSection } from '@/components/controls/Accordion'
import { Sheet } from '@/components/overlays/Sheet'

export interface FilterSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Uma seção da sanfona por filtro (ex.: Período, Situação). */
  sections: AccordionSection[]
  /** Seções que já abrem abertas. */
  defaultOpen?: string[]
  onClear: () => void
  onApply: () => void
  /** Desliga "Filtrar" enquanto algum filtro estiver incompleto. */
  applyDisabled?: boolean
}

/**
 * Painel de filtros (Figma "Filtros"): painel lateral estreito com cada filtro numa
 * seção da sanfona e os botões "Limpar" e "Filtrar" logo abaixo.
 */
export function FilterSheet({
  open,
  onOpenChange,
  sections,
  defaultOpen,
  onClear,
  onApply,
  applyDisabled,
}: FilterSheetProps) {
  return (
    <Sheet
      open={open}
      onOpenChange={onOpenChange}
      title="Filtros"
      description="Escolha os filtros da lista"
      size="sm"
    >
      <div className="flex flex-col gap-8">
        <Accordion type="multiple" defaultValue={defaultOpen} sections={sections} />
        <div className="flex justify-between gap-4">
          <Button variant="secondary" icon={X} onClick={onClear}>
            Limpar
          </Button>
          <Button variant="secondary" icon={Funnel} disabled={applyDisabled} onClick={onApply}>
            Filtrar
          </Button>
        </div>
      </div>
    </Sheet>
  )
}
