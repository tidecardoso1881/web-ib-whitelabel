import { KeyRound, RefreshCw, ShieldCheck } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/actions/Button'
import { EmptyState } from '@/components/feedback/EmptyState'
import { NotificationBell, type NotificationItem } from '@/components/feedback/NotificationBell'
import { Skeleton, SkeletonGroup } from '@/components/feedback/Skeleton'
import { PasswordDialog } from './PasswordDialog'
import { TokenDialog } from './TokenDialog'

const inicial: NotificationItem[] = [
  {
    id: 'n1',
    title: 'Boletos negociados',
    message: 'Você tem 3 boletos negociados aguardando aprovação.',
  },
  { id: 'n2', title: 'Pix agendado', message: 'O Pix para Ana Ribeiro sai amanhã às 9h.' },
  { id: 'n3', title: 'Limite atualizado', message: 'Seu limite diário de Pix foi ajustado.' },
  { id: 'n4', title: 'Novo acesso', message: 'Entramos na sua conta por um novo computador.' },
]

export function NotificationBellDemo() {
  const [items, setItems] = useState(inicial)
  const [result, setResult] = useState('')
  return (
    <div className="flex items-center gap-6">
      <NotificationBell
        items={items}
        onMarkRead={(id) => setItems((list) => list.filter((n) => n.id !== id))}
        onOpen={(id) => setResult(`Abrindo: ${items.find((n) => n.id === id)?.title}`)}
        onSeeAll={() => setResult('Abrindo a página de notificações')}
      />
      <Button size="sm" variant="ghost" icon={RefreshCw} onClick={() => setItems(inicial)}>
        Repor notificações
      </Button>
      <Result text={result} />
    </div>
  )
}

export function EmptyStatesDemo() {
  return (
    <div className="grid w-full gap-4 md:grid-cols-3">
      <div className="rounded-lg border border-line-subtle">
        <EmptyState title="Nenhum boleto por aqui">
          Quando você emitir um boleto, ele aparece nesta lista.
        </EmptyState>
      </div>
      <div className="rounded-lg border border-line-subtle">
        <EmptyState
          kind="sem-resultado"
          title="Nada encontrado com esses filtros"
          action={
            <Button size="sm" variant="secondary">
              Limpar filtros
            </Button>
          }
        >
          Tente outro período ou tire algum filtro.
        </EmptyState>
      </div>
      <div className="rounded-lg border border-line-subtle">
        <EmptyState
          kind="erro"
          title="Não conseguimos carregar o extrato"
          action={
            <Button size="sm" variant="secondary" icon={RefreshCw}>
              Tentar de novo
            </Button>
          }
        >
          Pode ser a conexão. Seus dados estão seguros.
        </EmptyState>
      </div>
    </div>
  )
}

export function SkeletonDemo() {
  return (
    <SkeletonGroup label="Carregando a Home" className="grid w-full gap-4 md:grid-cols-3">
      {Array.from({ length: 3 }, (_, i) => (
        <div key={i} className="flex flex-col gap-3 rounded-lg border border-line-subtle p-5">
          <Skeleton className="h-6 w-1/2" />
          <Skeleton className="h-24" />
          <Skeleton className="h-4 w-3/4" />
          <Skeleton className="h-4 w-2/3" />
        </div>
      ))}
    </SkeletonGroup>
  )
}

export function PasswordDemo() {
  const [open, setOpen] = useState(false)
  const [result, setResult] = useState('')
  return (
    <>
      <Button icon={KeyRound} onClick={() => setOpen(true)}>
        Aprovar com senha
      </Button>
      <PasswordDialog
        open={open}
        onOpenChange={setOpen}
        onConfirm={() => {
          setOpen(false)
          setResult('Senha conferida. Aprovação enviada.')
        }}
      />
      <Result text={result} />
    </>
  )
}

export function TokenDemo() {
  const [open, setOpen] = useState(false)
  const [error, setError] = useState<string>()
  const [result, setResult] = useState('')
  return (
    <>
      <Button icon={ShieldCheck} onClick={() => setOpen(true)}>
        Aprovar com token
      </Button>
      <TokenDialog
        open={open}
        onOpenChange={(o) => {
          setOpen(o)
          setError(undefined)
        }}
        error={error}
        onConfirm={(code) => {
          // Só na demonstração: "000000" mostra o erro; qualquer outro código passa.
          if (code === '000000') return setError('Token inválido ou expirado. Confira no app.')
          setOpen(false)
          setResult('Token conferido. Aprovação enviada.')
        }}
      />
      <Result text={result} />
    </>
  )
}

/** Mostra o que a demonstração faria de verdade (abrir, aprovar). */
function Result({ text }: { text: string }) {
  return (
    <p role="status" className="text-detail text-content-secondary">
      {text}
    </p>
  )
}
