import { QrCode } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@ib/ui/actions/Button'
import { RadioGroup } from '@ib/ui/controls/RadioGroup'
import { EmptyState } from '@ib/ui/feedback/EmptyState'
import { Select } from '@ib/ui/fields/Select'
import { TextField } from '@ib/ui/fields/TextField'
import { pix } from '../dados'
import { PainelPix } from './PainelPix'

const chaves = pix.chaves.map(({ tipo, valor }) => ({ label: `${tipo} · ${valor}`, value: valor }))
const tipos = [
  {
    value: 'estatico',
    label: 'Estático',
    description: 'Pode ser pago mais de uma vez, com ou sem valor.',
  },
  {
    value: 'dinamico',
    label: 'Dinâmico',
    description: 'Cobrança única, com valor e validade de 24 horas.',
  },
]

export function Receber() {
  const [tipo, setTipo] = useState('estatico')
  const [valor, setValor] = useState('')
  return (
    <>
      <div className="grid grid-cols-[minmax(0,5fr)_minmax(0,7fr)] gap-6">
        <PainelPix
          titulo="Gerar QR Code"
          apoio="Valor e descrição são opcionais no QR Code estático."
        >
          <form
            autoComplete="off"
            className="grid gap-5"
            onSubmit={(event) => event.preventDefault()}
          >
            <RadioGroup
              label="Tipo de QR Code"
              value={tipo}
              options={tipos}
              onValueChange={setTipo}
              orientation="horizontal"
            />
            <Select label="Chave para receber" defaultValue={chaves[0]?.value} options={chaves} />
            <TextField
              label="Valor"
              inputMode="numeric"
              placeholder="0,00"
              prefix="R$"
              hint={
                tipo === 'estatico'
                  ? 'Opcional. Sem valor, quem paga digita.'
                  : 'Obrigatório no QR Code dinâmico.'
              }
              value={valor}
              onChange={(event) => {
                const centavos = event.target.value.replace(/\D/g, '').slice(0, 10)
                setValor(
                  centavos
                    ? (Number(centavos) / 100).toLocaleString('pt-BR', { minimumFractionDigits: 2 })
                    : '',
                )
              }}
            />
            <TextField
              label="Descrição"
              maxLength={72}
              hint="Opcional. Aparece para quem paga, sem acentos."
            />
            <Button type="submit" icon={QrCode} className="justify-self-start">
              Gerar QR Code
            </Button>
          </form>
        </PainelPix>
        <PainelPix titulo="Seu QR Code aparece aqui">
          <EmptyState title="Nenhum QR Code gerado agora">
            Preencha os dados e clique em “Gerar QR Code”.
          </EmptyState>
        </PainelPix>
      </div>
      <PainelPix titulo="Últimos QR Codes" apoio="Os 10 QR Codes mais recentes desta conta.">
        <EmptyState size="compact" title="Você ainda não gerou QR Code." />
      </PainelPix>
    </>
  )
}
