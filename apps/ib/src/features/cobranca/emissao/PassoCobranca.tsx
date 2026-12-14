import { startOfToday } from 'date-fns'
import { RadioGroup } from '@/components/controls/RadioGroup'
import { DateField } from '@/components/data/DateField'
import { Select } from '@/components/fields/Select'
import { TextField } from '@/components/fields/TextField'
import { maskValor } from '@/features/pix/pagar/pagar'
import type { Cedente, DadosEmissaoBoleto, TipoBoleto } from '@/servicos/contratos/cobranca'
import { ParcelasEmissao } from './ParcelasEmissao'
import { tiposCobranca, type CamposCobranca } from './dadosEmissao'

interface PassoCobrancaProps {
  cedentes: Cedente[]
  campos: CamposCobranca
  onCampos: (dados: Partial<CamposCobranca>) => void
  erros: Partial<Record<keyof CamposCobranca, string>>
  previa: DadosEmissaoBoleto[]
}

export function PassoCobranca({ cedentes, campos, onCampos, erros, previa }: PassoCobrancaProps) {
  const { cedenteId, tipo, valor, vencimento, descricao, parcelas, fim } = campos
  return (
    <div className="grid gap-5">
      <Select
        label="Cedente"
        options={cedentes.map(({ id, nome }) => ({ value: id, label: nome }))}
        value={cedenteId}
        onValueChange={(id) => onCampos({ cedenteId: id })}
        error={erros.cedenteId}
      />
      <RadioGroup
        label="Tipo de cobrança"
        orientation="horizontal"
        options={Object.entries(tiposCobranca).map(([value, label]) => ({ value, label }))}
        value={tipo}
        onValueChange={(valor) => onCampos({ tipo: valor as TipoBoleto })}
      />
      <div className="grid gap-4 lg:grid-cols-2">
        <TextField
          label={tipo === 'parcelado' ? 'Valor total' : 'Valor'}
          hint={
            tipo === 'recorrente' ? 'Valor de cada boleto mensal.' : 'Mínimo de R$ 1,00 por boleto.'
          }
          prefix="R$"
          inputMode="numeric"
          maxLength={13}
          value={valor}
          onChange={(evento) => onCampos({ valor: maskValor(evento.target.value) })}
          error={erros.valor}
        />
        <DateField
          label={tipo === 'simples' ? 'Vencimento' : 'Primeiro vencimento'}
          value={vencimento}
          onChange={(dia) => onCampos({ vencimento: dia })}
          min={startOfToday()}
          hint="dd/mm/aaaa · Escolha um dia útil."
          error={erros.vencimento}
        />
        {tipo === 'parcelado' && (
          <Select
            label="Número de parcelas"
            options={Array.from({ length: 11 }, (_, indice) => {
              const n = indice + 2
              return { value: String(n), label: `${n} parcelas` }
            })}
            value={String(parcelas)}
            onValueChange={(n) => onCampos({ parcelas: Number(n) })}
          />
        )}
        {tipo === 'recorrente' && (
          <DateField
            label="Fim da recorrência"
            hint="dd/mm/aaaa · Inclui os vencimentos até esta data."
            value={fim}
            min={vencimento}
            onChange={(dia) => onCampos({ fim: dia })}
            error={erros.fim}
          />
        )}
        <TextField
          label="Descrição"
          value={descricao}
          onChange={(evento) => onCampos({ descricao: evento.target.value })}
          error={erros.descricao}
          maxLength={180}
          className="lg:col-span-2"
        />
      </div>
      {previa.length > 1 && (
        <ParcelasEmissao
          titulos={previa}
          rotulo={tipo === 'parcelado' ? 'Prévia das parcelas' : 'Prévia da recorrência'}
        />
      )}
    </div>
  )
}
