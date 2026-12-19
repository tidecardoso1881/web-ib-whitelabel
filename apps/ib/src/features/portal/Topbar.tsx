import { DropdownMenu, Popover } from 'radix-ui'
import {
  SlidersHorizontal,
  ArrowLeftRight,
  Blocks,
  Building2,
  ChevronDown,
  Eye,
  EyeOff,
  Lock,
  LogOut,
  Menu,
  Moon,
  Palette,
  Sun,
  SwatchBook,
} from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router'
import { IconButton } from '@ib/ui/actions/IconButton'
import { Money } from '@ib/ui/data/Money'
import { setHideValues, useHideValues } from '@ib/ui/data/hideValues'
import { NotificationBell } from '@ib/ui/feedback/NotificationBell'
import { Skeleton } from '@ib/ui/feedback/Skeleton'
import { SearchField } from '@ib/ui/fields/SearchField'
import { ConfirmDialog } from '@ib/ui/overlays/ConfirmDialog'
import { menuItemClass, menuPanelClass, panelClass } from '@ib/ui/overlays/overlayStyles'
import { modoAdmin } from '@/config/recursos'
import { useRotaLiberada } from '@/config/useRecurso'
import { DESTINO_NOTIFICACAO, contaMenu, contaMenuLista } from '@/features/conta/rotas'
import { demoUser, endSession, findAccount, servicos, type DemoAccount } from '@/servicos'
import { useConsulta, useSession } from '@/servicos/react'
import { TourMenu } from '@/features/tours/TourMenu'
import { isPortalPreview } from '@/lib/portalPreview'
import { useBrand } from '@ib/ui/theme/BrandContext'

const lastAccessFmt = new Intl.DateTimeFormat('pt-BR', {
  day: '2-digit',
  month: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
})

/** Último acesso fictício: um dia antes de entrar agora. */
const lastAccess = (startedAt: number) => lastAccessFmt.format(startedAt - 86_400_000)

function AccountData({ account, startedAt }: { account: DemoAccount; startedAt: number }) {
  return (
    <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-detail">
      <dt className="text-content-secondary">Empresa</dt>
      <dd className="font-bold text-content">{account.razaoSocial}</dd>
      <dt className="text-content-secondary">Agência e conta</dt>
      <dd className="text-content">
        {account.agencia} · {account.conta}
      </dd>
      <dt className="text-content-secondary">Categoria</dt>
      <dd className="text-content">{account.categoria}</dd>
      <dt className="text-content-secondary">Último acesso</dt>
      <dd className="text-content">{lastAccess(startedAt)}</dd>
    </dl>
  )
}

/**
 * Topo do portal (H3.1): saldo com o olho de ocultar valores, dados da conta, busca, tema,
 * sino e o menu do usuário. Em tela estreita os dados da conta ficam num menu.
 */
export function Topbar({ onOpenMenu }: { onOpenMenu?: () => void }) {
  const navigate = useNavigate()
  const session = useSession()
  const account = findAccount(session?.accountId)
  const saldo = useConsulta(
    account ? ['lancamentos', account.id] : null,
    () => servicos.lancamentos.saldo({ conta: account?.id ?? '' }),
    [account?.id],
  )
  const hidden = useHideValues()
  const { theme, setThemePreference } = useBrand()
  const [search, setSearch] = useState('')
  const usuario = session?.userId ?? ''
  const perfil = useConsulta(
    usuario ? ['usuario', usuario] : null,
    () => servicos.usuario.perfil({ usuario }),
    [usuario],
  )
  const naoLidas = useConsulta(
    usuario ? ['notificacoes', usuario] : null,
    () => servicos.notificacoes.listar({ usuario, naoLidas: true, tamanho: 100 }),
    [usuario],
  )
  const [encerrando, setEncerrando] = useState(false)
  const nome = perfil.dados?.nome ?? demoUser.nome
  const iniciais =
    perfil.dados?.iniciais ??
    nome
      .split(' ')
      .map((p) => p[0])
      .slice(0, 2)
      .join('')
  const marcarLida = (id: string) =>
    servicos.notificacoes.marcarLidas({ usuario, ids: [id] }).catch(() => undefined)
  if (!account || !session) return null
  const dark = theme === 'dark'

  return (
    <header className="flex flex-wrap items-center gap-x-6 gap-y-3 border-b border-line-subtle px-6 py-4">
      {onOpenMenu && (
        <IconButton
          variant="plain"
          icon={Menu}
          label="Abrir menu"
          labelSide="right"
          onClick={onOpenMenu}
        />
      )}
      <div className="flex flex-col">
        <span className="text-caption text-content-secondary">Saldo disponível</span>
        <div className="flex items-center gap-2">
          {saldo.dados ? (
            <Money value={saldo.dados.saldo} className="text-subtitle font-bold text-content" />
          ) : saldo.carregando ? (
            <Skeleton className="h-6 w-24" />
          ) : (
            <span className="text-detail text-content-secondary">Saldo indisponível</span>
          )}
          <IconButton
            variant="plain"
            icon={hidden ? EyeOff : Eye}
            label={hidden ? 'Mostrar valores' : 'Ocultar valores'}
            aria-pressed={hidden}
            disabled={isPortalPreview}
            labelSide="right"
            onClick={() => setHideValues(!hidden)}
          />
        </div>
      </div>

      <div className="hidden border-l border-line-subtle pl-6 xl:block">
        <p className="text-detail font-bold text-content">{account.razaoSocial}</p>
        <p className="text-caption text-content-secondary">
          Ag. {account.agencia} · Conta {account.conta} · {account.categoria} · Último acesso{' '}
          {lastAccess(session.startedAt)}
        </p>
      </div>

      <Popover.Root>
        <Popover.Trigger className="flex items-center gap-1 rounded-md px-2 py-1 text-detail text-content hover:bg-surface-raised focus-visible:outline-2 focus-visible:outline-line-focus xl:hidden">
          <Building2 aria-hidden className="size-4" />
          Dados da conta
          <ChevronDown aria-hidden className="size-4" />
        </Popover.Trigger>
        <Popover.Portal>
          <Popover.Content align="start" sideOffset={8} className={`${panelClass} rounded-lg p-4`}>
            <AccountData account={account} startedAt={session.startedAt} />
          </Popover.Content>
        </Popover.Portal>
      </Popover.Root>

      <div className="ml-auto flex items-center gap-3">
        <SearchField label="Buscar no banco" value={search} onValueChange={setSearch} collapsible />
        <IconButton
          variant="round"
          icon={dark ? Sun : Moon}
          label={dark ? 'Usar tema claro' : 'Usar tema escuro'}
          disabled={isPortalPreview}
          onClick={() => setThemePreference(dark ? 'light' : 'dark')}
        />
        <TourMenu disabled={isPortalPreview} />
        <NotificationBell
          disabled={isPortalPreview}
          max={5}
          items={(naoLidas.dados?.itens ?? []).map((n) => ({
            id: n.id,
            title: n.titulo,
            message: n.mensagem,
          }))}
          onMarkRead={(id) => void marcarLida(id)}
          onOpen={(id) => {
            const destino = naoLidas.dados?.itens.find((n) => n.id === id)?.destino
            void marcarLida(id)
            navigate(destino ? DESTINO_NOTIFICACAO[destino] : contaMenu.notificacoes.path)
          }}
          onSeeAll={() => navigate(contaMenu.notificacoes.path)}
        />
        <DropdownMenu.Root>
          <DropdownMenu.Trigger
            disabled={isPortalPreview}
            aria-label={`Menu de ${nome}, ${iniciais}`}
            className="flex size-12 items-center justify-center rounded-full bg-brand-fill text-label font-bold text-on-brand focus-visible:outline-2 focus-visible:outline-line-focus"
          >
            {iniciais}
          </DropdownMenu.Trigger>
          <DropdownMenu.Portal>
            <DropdownMenu.Content align="end" sideOffset={8} className={menuPanelClass}>
              <DropdownMenu.Label className="px-3 py-2 text-detail font-bold">
                {nome}
              </DropdownMenu.Label>
              {contaMenuLista.map(({ label, path, Icon }) => (
                <ItemDaConta
                  key={path}
                  label={label}
                  path={path}
                  Icon={Icon}
                  onSelect={() => navigate(path)}
                />
              ))}
              <DropdownMenu.Separator className="my-1 h-px bg-line-light" />
              {modoAdmin() && (
                <>
                  <DropdownMenu.Item
                    className={menuItemClass}
                    onSelect={() => navigate('/banco/admin/recursos')}
                  >
                    <SlidersHorizontal aria-hidden className="size-4" />
                    Recursos da demonstração
                  </DropdownMenu.Item>
                  <DropdownMenu.Item
                    className={menuItemClass}
                    onSelect={() => navigate('/componentes')}
                  >
                    <Blocks aria-hidden className="size-4" />
                    Componentes
                  </DropdownMenu.Item>
                  <DropdownMenu.Item className={menuItemClass} onSelect={() => navigate('/tema')}>
                    <SwatchBook aria-hidden className="size-4" />
                    Tokens e marca
                  </DropdownMenu.Item>
                </>
              )}
              <DropdownMenu.Item
                className={menuItemClass}
                onSelect={() => window.location.assign('/montar')}
              >
                <Palette aria-hidden className="size-4" />
                Editar marca
              </DropdownMenu.Item>
              <DropdownMenu.Item
                className={menuItemClass}
                onSelect={() => navigate('/entrar/conta')}
              >
                <ArrowLeftRight aria-hidden className="size-4" />
                Trocar de conta
              </DropdownMenu.Item>
              <DropdownMenu.Separator className="my-1 h-px bg-line-light" />
              <DropdownMenu.Item className={menuItemClass} onSelect={() => setEncerrando(true)}>
                <LogOut aria-hidden className="size-4" />
                Encerrar sessão
              </DropdownMenu.Item>
            </DropdownMenu.Content>
          </DropdownMenu.Portal>
        </DropdownMenu.Root>
      </div>
      <ConfirmDialog
        open={encerrando}
        onOpenChange={setEncerrando}
        title="Deseja encerrar a sessão?"
        confirmLabel="Encerrar sessão"
        cancelLabel="Continuar no banco"
        onConfirm={() => {
          endSession()
          navigate('/entrar', { replace: true })
        }}
      />
    </header>
  )
}

/** Item do menu da conta: mostra o cadeado quando o recurso da rota está bloqueado na demonstração. */
function ItemDaConta({
  label,
  path,
  Icon,
  onSelect,
}: {
  label: string
  path: string
  Icon: (typeof contaMenuLista)[number]['Icon']
  onSelect: () => void
}) {
  const liberado = useRotaLiberada(path)
  return (
    <DropdownMenu.Item className={menuItemClass} onSelect={onSelect}>
      <Icon aria-hidden className="size-4" />
      {label}
      {!liberado && (
        <>
          <Lock aria-hidden className="ml-auto size-4 text-content-secondary" />
          <span className="sr-only"> (bloqueado na demonstração)</span>
        </>
      )}
    </DropdownMenu.Item>
  )
}
