import { Funnel } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/actions/Button'
import { Accordion } from '@/components/controls/Accordion'
import { Checkbox } from '@/components/controls/Checkbox'
import { FilterChip } from '@/components/controls/ChipGroup'
import { FilterSheet } from './FilterSheet'
import { PeriodFilter } from './PeriodFilter'
import { periodLabel, presetRange, type Period } from './dates'

/** Demonstrações da sanfona e do painel de filtros. Dados fictícios. */

export function AccordionDemo() {
  return (
    <div className="w-full max-w-md">
      <Accordion
        type="single"
        defaultValue="taxas"
        sections={[
          {
            value: 'taxas',
            title: 'Quais são as taxas do boleto?',
            content: (
              <p className="text-detail text-content-secondary">
                A emissão é gratuita. A tarifa de R$ 1,90 só é cobrada quando o boleto é pago.
              </p>
            ),
          },
          {
            value: 'prazo',
            title: 'Em quanto tempo o pagamento cai na conta?',
            content: (
              <p className="text-detail text-content-secondary">
                No próximo dia útil depois da compensação.
              </p>
            ),
          },
          {
            value: 'cancelar',
            title: 'Posso cancelar um boleto emitido?',
            content: (
              <p className="text-detail text-content-secondary">
                Sim, enquanto ele não for pago, pelos três pontos da linha na lista.
              </p>
            ),
          },
        ]}
      />
    </div>
  )
}

const situacoes = ['A vencer', 'Vencido', 'Pago', 'Cancelado']

interface Filters {
  period: Period
  situacoes: string[]
}

const start = (): Filters => ({ period: { preset: '30', ...presetRange('30') }, situacoes: [] })

export function FilterSheetDemo() {
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState<Filters>(start)
  const [applied, setApplied] = useState<Filters | undefined>()
  const p = draft.period
  const incomplete = p.preset === 'personalizado' && (!p.from || !p.to || p.to < p.from)
  const toggle = (s: string, on: boolean) =>
    setDraft((d) => ({
      ...d,
      situacoes: on ? [...d.situacoes, s] : d.situacoes.filter((x) => x !== s),
    }))

  return (
    <div className="flex w-full flex-col gap-3">
      <div>
        <Button variant="secondary" icon={Funnel} onClick={() => setOpen(true)}>
          Filtros
        </Button>
      </div>
      <div className="flex min-h-8 flex-wrap gap-2" aria-live="polite">
        {applied && (
          <FilterChip
            label={`Período: ${periodLabel(applied.period)}`}
            onRemove={() => setApplied(undefined)}
          />
        )}
        {applied?.situacoes.map((s) => (
          <FilterChip
            key={s}
            label={s}
            onRemove={() =>
              setApplied((a) => a && { ...a, situacoes: a.situacoes.filter((x) => x !== s) })
            }
          />
        ))}
      </div>
      <FilterSheet
        open={open}
        onOpenChange={setOpen}
        defaultOpen={['periodo']}
        applyDisabled={incomplete}
        onClear={() => {
          setDraft(start())
          setApplied(undefined)
        }}
        onApply={() => {
          setApplied(draft)
          setOpen(false)
        }}
        sections={[
          {
            value: 'periodo',
            title: 'Período',
            content: (
              <PeriodFilter
                hideLabel
                value={draft.period}
                onChange={(period) => setDraft((d) => ({ ...d, period }))}
              />
            ),
          },
          {
            value: 'situacao',
            title: 'Situação',
            content: (
              <div className="flex flex-col gap-3">
                {situacoes.map((s) => (
                  <Checkbox
                    key={s}
                    label={s}
                    checked={draft.situacoes.includes(s)}
                    onCheckedChange={(c) => toggle(s, c)}
                  />
                ))}
              </div>
            ),
          },
        ]}
      />
    </div>
  )
}
