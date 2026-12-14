import { useState } from 'react'
import { Checkbox } from './Checkbox'
import { ChipGroup, FilterChip } from './ChipGroup'
import { RadioGroup } from './RadioGroup'
import { Switch } from './Switch'
import { Tabs } from './Tabs'

/** Demonstrações interativas do catálogo de Controles. */

const boletos = [
  'Boleto 00123 · R$ 1.250,00',
  'Boleto 00124 · R$ 980,00',
  'Boleto 00125 · R$ 3.400,00',
]

export function SelectAllDemo() {
  const [marked, setMarked] = useState<boolean[]>([true, false, false])
  const all = marked.every(Boolean)
  const some = marked.some(Boolean)
  return (
    <div className="flex w-full flex-col gap-3">
      <Checkbox
        label="Selecionar tudo"
        checked={all ? true : some ? 'indeterminate' : false}
        onCheckedChange={() => setMarked(marked.map(() => !all))}
      />
      <div className="ml-7 flex flex-col gap-3 border-l border-line-subtle pl-4">
        {boletos.map((b, i) => (
          <Checkbox
            key={b}
            label={b}
            checked={marked[i]}
            onCheckedChange={(c) => setMarked(marked.map((m, j) => (j === i ? c : m)))}
          />
        ))}
      </div>
    </div>
  )
}

export function RadioDemo() {
  const [v, setV] = useState('agora')
  return (
    <RadioGroup
      label="Quando pagar?"
      value={v}
      onValueChange={setV}
      options={[
        { value: 'agora', label: 'Agora' },
        { value: 'agendar', label: 'Agendar', description: 'Escolha a data na próxima tela' },
        { value: 'recorrente', label: 'Todo mês', disabled: true, description: 'Em breve' },
      ]}
    />
  )
}

export function SwitchDemo() {
  const [pix, setPix] = useState(true)
  const [sms, setSms] = useState(false)
  return (
    <div className="flex w-full flex-col gap-4">
      <Switch
        label="Avisar quando receber um PIX"
        description="Notificação no celular"
        checked={pix}
        onCheckedChange={setPix}
      />
      <Switch label="Receber código por SMS" checked={sms} onCheckedChange={setSms} />
      <Switch label="Saque no exterior" description="Liberado só pela agência" disabled />
    </div>
  )
}

export function TabsDemo() {
  return (
    <Tabs
      label="Situação dos boletos"
      className="w-full"
      items={[
        {
          value: 'aberto',
          label: 'Em aberto',
          count: 12,
          content: (
            <p className="text-body text-content-secondary">12 boletos aguardando pagamento.</p>
          ),
        },
        {
          value: 'pagos',
          label: 'Pagos',
          count: 48,
          content: <p className="text-body text-content-secondary">48 boletos pagos este mês.</p>,
        },
        {
          value: 'vencidos',
          label: 'Vencidos',
          count: 3,
          content: <p className="text-body text-content-secondary">3 boletos vencidos.</p>,
        },
        { value: 'baixados', label: 'Baixados', content: null, disabled: true },
      ]}
    />
  )
}

export function ChipsDemo() {
  const [tipo, setTipo] = useState('chave')
  return (
    <ChipGroup
      label="Tipo de transferência"
      value={tipo}
      onValueChange={setTipo}
      options={[
        { value: 'chave', label: 'Chave PIX' },
        { value: 'agencia', label: 'PIX Agência e conta' },
        { value: 'ted', label: 'TED' },
        { value: 'tef', label: 'TEF' },
      ]}
    />
  )
}

export function FilterChipsDemo() {
  const start = ['Últimos 30 dias', 'Pago', 'Vencido']
  const [filters, setFilters] = useState(start)
  return (
    <div className="flex flex-wrap items-center gap-2">
      {filters.map((f) => (
        <FilterChip key={f} label={f} onRemove={() => setFilters(filters.filter((x) => x !== f))} />
      ))}
      {filters.length === 0 && (
        <button
          type="button"
          onClick={() => setFilters(start)}
          className="text-detail text-brand-primary underline"
        >
          Repor filtros
        </button>
      )}
    </div>
  )
}
