import { RadioGroup } from '@/components/controls/RadioGroup'
import { DateField } from '@/components/data/DateField'
import { FilterSheet } from '@/components/data/FilterSheet'
import { situacoesDda, type FiltrosDda } from './dda'

interface DdaFiltrosProps {
  aberto: boolean
  fechar: () => void
  aplicar: () => void
  filtros: FiltrosDda
  alterar: (filtros: FiltrosDda) => void
}

const opcoesSituacao = [{ value: 'todas', label: 'Todas' }, ...situacoesDda]

export function DdaFiltros({ aberto, fechar, aplicar, filtros, alterar }: DdaFiltrosProps) {
  const { inicio, fim, situacao } = filtros
  const periodoInvertido = !!(inicio && fim && fim < inicio)

  return (
    <FilterSheet
      open={aberto}
      onOpenChange={(open) => {
        if (!open) fechar()
      }}
      defaultOpen={['vencimento', 'situacao']}
      sections={[
        {
          value: 'vencimento',
          title: 'Período de vencimento',
          content: (
            <div className="grid grid-cols-2 gap-4">
              <DateField
                label="Início"
                value={inicio}
                max={fim}
                onChange={(data) => alterar({ ...filtros, inicio: data })}
              />
              <DateField
                label="Fim"
                value={fim}
                min={inicio}
                error={periodoInvertido ? 'O fim vem antes do início.' : undefined}
                onChange={(data) => alterar({ ...filtros, fim: data })}
              />
            </div>
          ),
        },
        {
          value: 'situacao',
          title: 'Situação',
          content: (
            <RadioGroup
              label="Situação"
              hideLabel
              value={situacao ?? 'todas'}
              options={opcoesSituacao}
              onValueChange={(value) =>
                alterar({
                  ...filtros,
                  situacao: situacoesDda.find((item) => item.value === value)?.value,
                })
              }
            />
          ),
        },
      ]}
      applyDisabled={periodoInvertido}
      onClear={() => alterar({})}
      onApply={aplicar}
    />
  )
}
