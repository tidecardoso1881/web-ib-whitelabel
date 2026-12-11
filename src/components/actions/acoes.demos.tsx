import { Check, FileText, QrCode, Send } from 'lucide-react'
import { useState } from 'react'
import { PixIcon } from '@/components/ui/icons/customIcons'
import { Button } from './Button'
import { ShortcutTile } from './ShortcutTile'
import { ToggleButton } from './ToggleButton'

/** Demonstrações interativas do catálogo de Ações. */
export function SendDemo() {
  const [sending, setSending] = useState(false)
  return (
    <Button
      icon={Send}
      loading={sending}
      loadingText="Enviando…"
      onClick={() => {
        setSending(true)
        setTimeout(() => setSending(false), 2500)
      }}
    >
      Enviar Pix
    </Button>
  )
}

const periods = ['Hoje', '7 dias', '15 dias', '30 dias']

export function PeriodDemo() {
  const [period, setPeriod] = useState('7 dias')
  return (
    <div role="group" aria-label="Período" className="flex flex-wrap gap-2">
      {periods.map((p) => (
        <ToggleButton key={p} size="sm" pressed={period === p} onPressedChange={() => setPeriod(p)}>
          {p}
        </ToggleButton>
      ))}
    </div>
  )
}

export function FilterDemo() {
  const [only, setOnly] = useState(false)
  return (
    <ToggleButton icon={only ? Check : undefined} pressed={only} onPressedChange={setOnly}>
      Só pendentes
    </ToggleButton>
  )
}

const pixShortcuts = [
  { id: 'pagar', label: 'Pagar com QR Code', Icon: QrCode },
  { id: 'transferir', label: 'Transferir', Icon: PixIcon },
  { id: 'copia', label: 'Pix Copia e Cola', Icon: FileText },
]

export function ShortcutTabsDemo() {
  const [selected, setSelected] = useState('transferir')
  return (
    <div role="group" aria-label="O que você quer fazer no Pix?" className="flex flex-wrap gap-4">
      {pixShortcuts.map(({ id, label, Icon }) => (
        <ShortcutTile
          key={id}
          icon={Icon}
          shape="wide"
          selected={selected === id}
          onClick={() => setSelected(id)}
        >
          {label}
        </ShortcutTile>
      ))}
    </div>
  )
}
