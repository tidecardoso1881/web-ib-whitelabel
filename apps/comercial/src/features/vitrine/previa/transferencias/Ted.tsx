import { ChevronRight } from 'lucide-react'
import { useState } from 'react'
import { BANCO_PROPRIO, bancosTransferencia } from '@ib/contratos/bancos'
import { Button } from '@ib/ui/actions/Button'
import { RadioGroup } from '@ib/ui/controls/RadioGroup'
import { DateField } from '@ib/ui/data/DateField'
import { Select } from '@ib/ui/fields/Select'
import { TextField } from '@ib/ui/fields/TextField'

const bancos = bancosTransferencia.filter(({ value }) => value !== BANCO_PROPRIO)
const painel = 'space-y-4 rounded-lg bg-surface p-6 shadow-card'
const campos = 'grid grid-cols-2 gap-4'

export function Ted() {
  const [finalidade, setFinalidade] = useState('')
  const [quando, setQuando] = useState('hoje')
  const [data, setData] = useState<Date>()

  return (
    <form
      className="flex flex-col gap-6"
      autoComplete="off"
      onSubmit={(event) => event.preventDefault()}
    >
      <section className={painel}>
        <header className="space-y-1">
          <h2 className="text-subtitle">Destino</h2>
          <p className="text-detail text-content-secondary">
            Informe a conta que vai receber a transferência.
          </p>
        </header>
        <Button variant="ghost" iconEnd={ChevronRight} size="sm">
          Selecionar um favorecido cadastrado
        </Button>
        <div className={campos}>
          <Select label="Banco" options={bancos} />
          <Select
            label="Tipo de conta"
            options={[
              { label: 'Conta corrente', value: 'corrente' },
              { label: 'Conta poupança', value: 'poupanca' },
              { label: 'Conta de pagamento', value: 'pagamento' },
            ]}
          />
          <TextField label="Agência" maxLength={10} placeholder="0001" />
          <TextField label="Conta com dígito" maxLength={22} placeholder="00000-0" />
          <TextField label="Nome ou razão social" maxLength={120} />
          <TextField label="CPF ou CNPJ" inputMode="numeric" maxLength={18} />
        </div>
      </section>
      <section className={painel}>
        <h2 className="text-subtitle">Valor e data</h2>
        <div className={campos}>
          <TextField
            label="Valor"
            prefix="R$"
            placeholder="0,00"
            inputMode="decimal"
            maxLength={18}
          />
          <TextField
            label="Finalidade"
            hint={`A finalidade aparece no comprovante. ${finalidade.length}/140`}
            placeholder="Ex.: pagamento a fornecedor"
            maxLength={140}
            value={finalidade}
            onChange={(event) => setFinalidade(event.target.value)}
          />
        </div>
        <RadioGroup
          label="Quando transferir?"
          value={quando}
          onValueChange={setQuando}
          options={[
            { label: 'Hoje', description: 'Em dias úteis, até as 17h de Brasília.', value: 'hoje' },
            {
              label: 'Agendar',
              description: 'Escolha uma data futura em dia útil.',
              value: 'agendar',
            },
          ]}
        />
        {quando === 'agendar' && (
          <DateField label="Data da transferência" value={data} onChange={setData} />
        )}
      </section>
      <Button className="self-start" type="submit">
        Continuar
      </Button>
    </form>
  )
}
