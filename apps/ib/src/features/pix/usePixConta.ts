import { useEffect, useMemo } from 'react'
import { useConsulta, useSession } from '@/servicos/react'
import { assinar, dadosIniciaisPix, findAccount, servicos } from '@/servicos'

/** A projeção local preenche só a primeira leitura, até a consulta da mesma conta resolver. */
export function usePixConta() {
  const account = findAccount(useSession()?.accountId)
  const conta = account?.id
  const iniciais = useMemo(() => (conta ? dadosIniciaisPix(conta) : undefined), [conta])
  const consulta = useConsulta(
    conta ? ['pix', conta] : null,
    () => servicos.pix.painel({ conta: conta ?? '' }),
    [conta],
  )
  const { recarregar } = consulta
  useEffect(() => assinar('limites', recarregar), [recarregar])
  useEffect(() => assinar('aprovacoes', recarregar), [recarregar])
  const dados = consulta.carregando ? iniciais : consulta.dados
  return { account, dados, consulta }
}
