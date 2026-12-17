import { useState } from 'react'
import { ajusteCoreSchema, type AjusteCore, type ContaCore } from '@ib/contratos/core-contas'
import { Select } from '@ib/ui/fields/Select'
import { TextField } from '@ib/ui/fields/TextField'
import { RadioGroup } from '@ib/ui/controls/RadioGroup'
import { Button } from '@ib/ui/actions/Button'
import { ArrowRight } from 'lucide-react'
import { centavos } from './admin'

interface AjusteSaldoProps {
  contas: ContaCore[]
  revisar: (ajuste: AjusteCore) => void
}
export function AjusteSaldo({ contas, revisar }: AjusteSaldoProps) {
  const [conta, setConta] = useState(contas[0].id)
  const [tipo, setTipo] = useState('credito')
  const [valor, setValor] = useState('')
  const [motivo, setMotivo] = useState('')
  const [validar, setValidar] = useState(false)
  const valorCentavos = centavos(valor)
  return (
    <form
      className="grid grid-cols-2 items-end gap-6 rounded-lg border border-line-subtle bg-surface p-6 lg:grid-cols-6"
      onSubmit={(e) => {
        e.preventDefault()
        const dados = ajusteCoreSchema.safeParse({ conta, tipo, valorCentavos, motivo })
        if (!dados.success) {
          setValidar(true)
          const campo = e.currentTarget.elements.namedItem(valorCentavos ? 'motivo' : 'valor')
          if (campo instanceof HTMLInputElement) campo.focus()
          return
        }
        revisar(dados.data)
      }}
    >
      <h2 className="col-span-full text-title">Ajuste de saldo</h2>
      <Select
        className="col-span-full lg:col-span-3"
        label="Conta"
        options={contas.map((c) => ({ value: c.id, label: c.numero + ' · ' + c.titular }))}
        value={conta}
        onValueChange={setConta}
      />
      <RadioGroup
        className="self-start lg:col-span-2"
        label="Operação"
        orientation="horizontal"
        options={[
          { value: 'credito', label: 'Crédito' },
          { value: 'debito', label: 'Débito' },
        ]}
        value={tipo}
        onValueChange={setTipo}
      />
      <TextField
        name="valor"
        label="Valor"
        prefix="R$"
        inputMode="decimal"
        placeholder="0,00"
        value={valor}
        required
        maxLength={22}
        onChange={(e) => setValor(e.target.value)}
        error={validar && !valorCentavos ? 'Informe um valor positivo, como 10,50.' : undefined}
      />
      <TextField
        className="col-span-full lg:col-span-4"
        name="motivo"
        label="Motivo"
        placeholder="Descreva o motivo do ajuste"
        required
        maxLength={500}
        value={motivo}
        onChange={(e) => setMotivo(e.target.value)}
        error={validar && !motivo.trim() ? 'Informe o motivo.' : undefined}
      />
      <Button
        className="col-start-2 justify-self-end lg:col-span-2"
        type="submit"
        variant="primary"
        iconEnd={ArrowRight}
      >
        Revisar ajuste
      </Button>
    </form>
  )
}
