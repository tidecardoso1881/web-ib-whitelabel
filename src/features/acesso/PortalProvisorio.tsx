import { useNavigate } from 'react-router'
import { ArrowLeftRight, LogOut } from 'lucide-react'
import { Button } from '@/components/actions/Button'
import { AppBackground } from '@/components/brand/AppBackground'
import { BrandLogo } from '@/components/brand/BrandLogo'
import { endSession } from '@/servicos'
import { useSession } from '@/servicos/react'
import { findAccount } from '@/servicos'

/** Tela provisória do banco até o E3 (estrutura do portal): mostra a conta, trocar e sair. */
export function PortalProvisorio() {
  const navigate = useNavigate()
  const account = findAccount(useSession()?.accountId)
  return (
    <div className="min-h-dvh font-base text-content">
      <AppBackground />
      <header className="flex flex-wrap items-center justify-between gap-4 px-8 py-5">
        <BrandLogo className="h-10 max-w-40 object-contain" />
        <div className="flex flex-wrap gap-3">
          <Button
            variant="secondary"
            size="sm"
            icon={ArrowLeftRight}
            onClick={() => navigate('/entrar/conta')}
          >
            Trocar de conta
          </Button>
          <Button
            variant="ghost"
            size="sm"
            icon={LogOut}
            onClick={() => {
              endSession()
              navigate('/entrar', { replace: true })
            }}
          >
            Sair
          </Button>
        </div>
      </header>
      <main className="mx-auto flex max-w-2xl flex-col gap-4 px-8 py-16">
        <h1 className="text-page-title text-content">{account?.razaoSocial}</h1>
        <p className="text-body text-content-secondary">
          Ag. {account?.agencia} · Conta {account?.conta} · {account?.categoria}
        </p>
        <p className="rounded-lg bg-surface p-5 text-body text-content-secondary">
          Você entrou no banco. O topo, o menu e a Home com os widgets chegam nos próximos épicos.
        </p>
      </main>
    </div>
  )
}
