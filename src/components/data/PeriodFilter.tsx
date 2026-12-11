import { useState } from 'react'
import { RadioGroup } from '@/components/controls/RadioGroup'
import { DateField } from './DateField'
import { periodPresets, presetRange, type Period, type PeriodPreset } from './dates'

/**
 * Filtro de período (Figma "Filtros"): períodos prontos e "Personalizado", que abre os
 * campos Início e Fim. O fim não pode ficar antes do início.
 */
export function PeriodFilter({
  value,
  onChange,
  today: todayProp,
  hideLabel,
}: {
  value: Period
  onChange: (p: Period) => void
  /** Data de referência para "Hoje" (padrão: hoje de verdade). */
  today?: Date
  /** Esconde o título "Período" (ex.: dentro da seção "Período" do painel de filtros). */
  hideLabel?: boolean
}) {
  // Hoje fica guardado na montagem, para não mudar a cada renderização.
  const [now] = useState(() => new Date())
  const today = todayProp ?? now
  const custom = value.preset === 'personalizado'
  const backwards = custom && value.from && value.to && value.to < value.from
  return (
    <div className="flex flex-col gap-5">
      <RadioGroup
        label="Período"
        hideLabel={hideLabel}
        value={value.preset}
        onValueChange={(v) => {
          const preset = v as PeriodPreset
          onChange(
            preset === 'personalizado'
              ? { preset, from: value.from, to: value.to }
              : { preset, ...presetRange(preset, today) },
          )
        }}
        options={periodPresets}
      />
      {custom && (
        <div className="grid grid-cols-2 gap-4">
          <DateField
            label="Início"
            value={value.from}
            max={today}
            onChange={(from) => onChange({ ...value, from })}
          />
          <DateField
            label="Fim"
            value={value.to}
            min={value.from}
            max={today}
            error={backwards ? 'O fim vem antes do início' : undefined}
            onChange={(to) => onChange({ ...value, to })}
          />
        </div>
      )}
    </div>
  )
}
