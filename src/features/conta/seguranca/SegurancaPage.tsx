import { ContaPageHeader } from '../comum/ContaPageHeader'
import { Dispositivos } from './Dispositivos'
import { HistoricoAcessos } from './HistoricoAcessos'
import { TokenSecao } from './TokenSecao'
import { TrocarSenha } from './TrocarSenha'

/** Segurança da conta (H12.5): senha eletrônica, dispositivos, token e histórico de acessos. */
export function SegurancaPage() {
  return (
    <>
      <ContaPageHeader
        title="Segurança"
        subtitle="Proteja a sua conta: senha, dispositivos, token e acessos."
      />
      <div className="flex min-w-0 flex-col gap-6">
        <TrocarSenha />
        <Dispositivos />
        <TokenSecao />
        <HistoricoAcessos />
      </div>
    </>
  )
}
