import { Eye, Search, Sun, Moon, PlayCircle, Bell } from 'lucide-react'
import { IconButton } from '@ib/ui/actions/IconButton'
import { Money } from '@ib/ui/data/Money'
import { useBrand } from '@ib/ui/theme/BrandContext'
import { conta } from './dados'

export function Topo() {
  const { theme } = useBrand()
  const iniciais = conta.nome
    .split(' ')
    .map((parte) => parte[0])
    .join('')
  return (
    <header className="flex items-center gap-6 border-b border-line-subtle px-6 py-4">
      <div>
        <p className="text-caption text-content-secondary">Saldo disponível</p>
        <div className="flex items-center gap-2">
          <Money className="text-subtitle font-bold" value={conta.saldo} />
          <IconButton label="Ocultar valores" icon={Eye} variant="plain" disabled />
        </div>
      </div>
      <div className="border-l border-line-subtle pl-6">
        <p className="text-detail font-bold">{conta.empresa}</p>
        <p className="text-caption text-content-secondary">
          Ag. {conta.agencia} · Conta {conta.numero} · Pessoa jurídica · Último acesso{' '}
          {conta.acesso}
        </p>
      </div>
      <div className="ml-auto flex items-center gap-3">
        <IconButton label="Buscar no banco" icon={Search} disabled variant="round" />
        <IconButton
          label="Alternar tema"
          icon={theme === 'dark' ? Sun : Moon}
          disabled
          variant="round"
        />
        <IconButton label="Demonstração" icon={PlayCircle} disabled variant="round" />
        <IconButton label="Notificações" icon={Bell} disabled variant="round" />
        <button
          type="button"
          disabled
          className="size-12 rounded-full bg-brand-fill text-label font-bold text-on-brand"
        >
          {iniciais} <span className="sr-only">Menu de {conta.nome}</span>
        </button>
      </div>
    </header>
  )
}
