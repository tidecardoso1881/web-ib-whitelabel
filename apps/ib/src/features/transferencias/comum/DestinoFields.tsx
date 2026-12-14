import { useState } from 'react'
import { Select } from '@/components/fields/Select'
import { TextField } from '@/components/fields/TextField'
import {
  bancosTransferencia,
  tiposConta,
  validarCampoDestino,
  type DestinoForm,
  type ErrosDestino,
} from './destino'

interface DestinoFieldsProps {
  value: DestinoForm
  onChange: (value: DestinoForm) => void
  errors?: ErrosDestino
  bancos?: typeof bancosTransferencia
  campos?: readonly (keyof DestinoForm)[]
  disabled?: boolean
}

const todos: readonly (keyof DestinoForm)[] = [
  'banco',
  'tipoConta',
  'agencia',
  'conta',
  'nome',
  'documento',
]

const camposTexto = {
  agencia: { label: 'Agência', placeholder: '0001', maxLength: 10 },
  conta: { label: 'Conta com dígito', placeholder: '00000-0', maxLength: 22 },
  nome: { label: 'Nome ou razão social', maxLength: 120 },
  documento: { label: 'CPF ou CNPJ', maxLength: 18 },
} as const

export function DestinoFields({
  value,
  onChange,
  errors,
  bancos = bancosTransferencia,
  campos = todos,
  disabled,
}: DestinoFieldsProps) {
  const [tocados, setTocados] = useState<Partial<Record<keyof DestinoForm, boolean>>>({})

  return (
    <div className="grid min-w-0 gap-4 md:grid-cols-2">
      {campos.map((campo) => {
        const error =
          errors?.[campo] ?? (tocados[campo] ? validarCampoDestino(campo, value[campo]) : undefined)

        if (campo === 'banco' || campo === 'tipoConta') {
          return (
            <Select
              key={campo}
              label={campo === 'banco' ? 'Banco' : 'Tipo de conta'}
              options={campo === 'banco' ? bancos : tiposConta}
              value={value[campo]}
              disabled={disabled}
              onValueChange={(novo) => onChange({ ...value, [campo]: novo })}
              error={error}
            />
          )
        }

        return (
          <TextField
            key={campo}
            {...camposTexto[campo]}
            name={campo}
            autoComplete="off"
            inputMode={campo === 'documento' ? 'numeric' : undefined}
            value={value[campo]}
            disabled={disabled}
            onChange={(event) => onChange({ ...value, [campo]: event.target.value })}
            onBlur={() => setTocados((atual) => ({ ...atual, [campo]: true }))}
            error={error}
          />
        )
      })}
    </div>
  )
}
