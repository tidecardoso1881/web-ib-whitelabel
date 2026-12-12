import { Money } from '@/components/data/Money'
import { useSession } from '@/demo/session'
import { demoUser, findAccount } from '@/demo/usuarios'

/** Início provisório até o E4 (Home e painel de widgets). */
export function HomeProvisoria() {
  const account = findAccount(useSession()?.accountId)
  if (!account) return null
  return (
    <section className="flex flex-col gap-4">
      <h1 className="text-page-title text-content">
        Olá, {demoUser.nome.split(' ')[0]}! Que bom ter você de volta.
      </h1>
      <div className="max-w-md rounded-lg bg-surface p-6 shadow-card">
        <p className="text-detail text-content-secondary">Saldo de {account.razaoSocial}</p>
        <Money value={account.saldo} className="text-page-title font-bold text-content" />
      </div>
      <p className="text-body text-content-secondary">
        O painel de widgets da Início chega no próximo épico.
      </p>
    </section>
  )
}
