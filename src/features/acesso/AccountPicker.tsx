import { useNavigate } from 'react-router'
import { Building2, ChevronRight } from 'lucide-react'
import { BrandLogo } from '@/components/brand/BrandLogo'
import { chooseAccount, endSession } from '@/servicos'
import { useSession } from '@/servicos/react'
import { demoUser } from '@/servicos'
import { useBrand } from '@/theme/BrandContext'
import { AuthFrame } from './AuthFrame'

/** Escolha da conta (H2.3): uma linha por empresa do usuário. */
export function AccountPicker() {
  const navigate = useNavigate()
  const { brand } = useBrand()
  const session = useSession()

  const pick = (id: string) => {
    chooseAccount(id)
    navigate('/banco', { replace: true })
  }

  return (
    <AuthFrame>
      <div className="flex flex-col gap-6">
        <BrandLogo className="h-10 max-w-40 self-start object-contain" />
        <div className="flex flex-col gap-2">
          <h1 className="text-page-title text-content">Escolha a conta</h1>
          <p className="text-body text-content-secondary">
            Olá, {demoUser.nome.split(' ')[0]}. Você tem acesso a {demoUser.contas.length} empresas.
          </p>
        </div>
        <ul className="flex flex-col gap-3">
          {demoUser.contas.map((c) => {
            const current = session?.accountId === c.id
            return (
              <li key={c.id}>
                <button
                  type="button"
                  onClick={() => pick(c.id)}
                  aria-current={current || undefined}
                  className="flex min-h-11 w-full items-center gap-4 rounded-lg border border-line-subtle bg-surface p-4 text-left transition-colors hover:border-brand-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-line-focus aria-[current]:border-brand-primary"
                >
                  <Building2 aria-hidden className="size-6 shrink-0 text-brand-primary" />
                  <span className="flex min-w-0 flex-1 flex-col gap-1">
                    <span className="text-subtitle text-content">{c.razaoSocial}</span>
                    <span className="text-detail text-content-secondary">
                      {brand.name} · Ag. {c.agencia} · Conta {c.conta}
                    </span>
                    <span className="text-detail text-content-secondary">
                      CNPJ {c.cnpj} · {c.categoria}
                      {current ? ' · conta atual' : ''}
                    </span>
                  </span>
                  <ChevronRight aria-hidden className="size-5 shrink-0 text-content-secondary" />
                </button>
              </li>
            )
          })}
        </ul>
        <button
          type="button"
          onClick={() => {
            endSession()
            navigate('/entrar', { replace: true })
          }}
          className="self-start text-detail text-content-secondary underline-offset-4 hover:underline"
        >
          Sair
        </button>
      </div>
    </AuthFrame>
  )
}
