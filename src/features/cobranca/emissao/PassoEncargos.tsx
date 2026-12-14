import { DateField } from '@/components/data/DateField'
import { TextField } from '@/components/fields/TextField'
import type { EncargosBoleto } from '@/servicos/contratos/cobranca'

export interface CamposEncargos {
  juros: string
  multa: string
  desconto: string
  descontoAte?: Date
}

interface PassoEncargosProps {
  campos: CamposEncargos
  onCampos: (dados: Partial<CamposEncargos>) => void
  vencimento?: Date
  erros: Partial<Record<keyof EncargosBoleto, string>>
}

export function PassoEncargos({ campos, onCampos, vencimento, erros }: PassoEncargosProps) {
  return (
    <div className="grid gap-5">
      <p className="text-detail text-content-secondary">
        Os valores do perfil padrão já estão preenchidos. Você pode ajustá-los para esta emissão.
      </p>
      <div className="grid gap-4 lg:grid-cols-2">
        <TextField
          label="Juros ao mês"
          hint="Até 1% ao mês, proporcional aos dias de atraso."
          suffix="%"
          inputMode="decimal"
          maxLength={5}
          value={campos.juros}
          onChange={(evento) => onCampos({ juros: evento.target.value })}
          error={erros.juros}
        />
        <TextField
          label="Multa"
          hint="Até 2%, cobrada uma vez após o vencimento."
          suffix="%"
          inputMode="decimal"
          maxLength={5}
          value={campos.multa}
          onChange={(evento) => onCampos({ multa: evento.target.value })}
          error={erros.multa}
        />
        <TextField
          label="Desconto"
          hint="Use 0% para emitir sem desconto."
          suffix="%"
          inputMode="decimal"
          maxLength={5}
          value={campos.desconto}
          onChange={(evento) => onCampos({ desconto: evento.target.value })}
          error={erros.desconto}
        />
        <DateField
          label="Desconto até"
          value={campos.descontoAte}
          onChange={(dia) => onCampos({ descontoAte: dia })}
          hint="dd/mm/aaaa · Até o primeiro vencimento."
          max={vencimento}
          error={erros.descontoAte}
        />
      </div>
    </div>
  )
}
