import { addYears, parseISO } from 'date-fns'
import { useMemo, useState } from 'react'
import { ChipGroup } from '@/components/controls/ChipGroup'
import { RadioGroup } from '@/components/controls/RadioGroup'
import { DateField } from '@/components/data/DateField'
import { FilterSheet } from '@/components/data/FilterSheet'
import { TextField } from '@/components/fields/TextField'
import {
  canaisExtrato,
  diaExtrato,
  erroDatas,
  erroValor,
  periodoExtrato,
  periodosExtrato,
  type FiltrosExtrato,
} from './filtrosExtrato'

interface ExtratoFiltrosProps {
  open: boolean
  filtros: FiltrosExtrato
  hoje: Date
  onClose: () => void
  onApply: (filtros: FiltrosExtrato) => void
  onClear: () => void
}

export function ExtratoFiltros({
  open,
  filtros,
  hoje,
  onClose,
  onApply,
  onClear,
}: ExtratoFiltrosProps) {
  const [rascunho, setRascunho] = useState(filtros)
  const [base, setBase] = useState(filtros)
  if (base !== filtros) {
    setBase(filtros)
    setRascunho(filtros)
  }
  const alterar = (mudanca: Partial<FiltrosExtrato>) =>
    setRascunho((anterior) => ({ ...anterior, ...mudanca }))
  const dataInicial = useMemo(
    () => (rascunho.de ? parseISO(rascunho.de) : undefined),
    [rascunho.de],
  )
  const dataFinal = useMemo(
    () => (rascunho.ate ? parseISO(rascunho.ate) : undefined),
    [rascunho.ate],
  )
  const erroPeriodo = erroDatas(rascunho)
  const erroMin = erroValor(rascunho, 'min')
  const erroMax = erroValor(rascunho, 'max')

  return (
    <FilterSheet
      open={open}
      onOpenChange={(open) => {
        if (open) return
        setRascunho(filtros)
        onClose()
      }}
      defaultOpen={['periodo', 'canal', 'valor']}
      onApply={() => onApply(rascunho)}
      onClear={() => {
        setRascunho(filtros)
        onClear()
      }}
      applyDisabled={!dataInicial || !dataFinal || !!(erroPeriodo || erroMin || erroMax)}
      sections={[
        {
          value: 'periodo',
          title: 'Período',
          content: (
            <div className="flex flex-col gap-4">
              <RadioGroup
                label="Período"
                hideLabel
                options={[...periodosExtrato]}
                value={rascunho.periodo}
                onValueChange={(value) => {
                  const periodo = periodosExtrato.find((opcao) => opcao.value === value)?.value
                  if (!periodo) return
                  alterar(
                    periodo === 'personalizado'
                      ? { periodo }
                      : { periodo, ...periodoExtrato(periodo, hoje) },
                  )
                }}
              />
              {rascunho.periodo === 'personalizado' && (
                <>
                  <DateField
                    label="Início"
                    value={dataInicial}
                    onChange={(d) => alterar({ de: d && diaExtrato(d) })}
                  />
                  <DateField
                    label="Fim"
                    value={dataFinal}
                    min={dataInicial}
                    max={dataInicial && addYears(dataInicial, 1)}
                    error={erroPeriodo}
                    onChange={(d) => alterar({ ate: d && diaExtrato(d) })}
                  />
                </>
              )}
            </div>
          ),
        },
        {
          value: 'canal',
          title: 'Canal',
          content: (
            <ChipGroup
              type="multiple"
              label="Canais da movimentação"
              options={canaisExtrato.map((canal) => ({ value: canal, label: canal }))}
              value={rascunho.canais}
              onValueChange={(selecao) =>
                alterar({ canais: canaisExtrato.filter((canal) => selecao.includes(canal)) })
              }
            />
          ),
        },
        {
          value: 'valor',
          title: 'Valor',
          content: (
            <div className="flex flex-col gap-4">
              <TextField
                label="Valor mínimo"
                inputMode="decimal"
                prefix="R$"
                maxLength={15}
                value={rascunho.min}
                error={erroMin}
                onChange={(e) => alterar({ min: e.target.value })}
              />
              <TextField
                label="Valor máximo"
                inputMode="decimal"
                prefix="R$"
                maxLength={15}
                value={rascunho.max}
                error={erroMax}
                onChange={(e) => alterar({ max: e.target.value })}
              />
            </div>
          ),
        },
      ]}
    />
  )
}
