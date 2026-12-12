import type { ReactNode } from 'react'
import { Button } from '@/components/actions/Button'
import type { ErroServico } from '@/servicos'
import { Alert } from './Alert'
import { EmptyState } from './EmptyState'
import { Skeleton, SkeletonGroup } from './Skeleton'

interface ConsultaEstadoProps {
  carregando: boolean
  erro: ErroServico | null
  recarregar: () => void
  vazio?: boolean
  tituloVazio?: string
  mensagemVazia?: ReactNode
  esqueleto?: ReactNode
  children?: ReactNode
}

export function ConsultaEstado({
  carregando,
  erro,
  recarregar,
  vazio,
  tituloVazio = 'Nenhum resultado',
  mensagemVazia,
  esqueleto,
  children,
}: ConsultaEstadoProps) {
  if (carregando) {
    return (
      esqueleto ?? (
        <SkeletonGroup>
          <Skeleton className="h-24" />
        </SkeletonGroup>
      )
    )
  }
  if (erro) {
    return (
      <Alert
        tone="erro"
        title="Não foi possível carregar os dados"
        action={
          <Button variant="secondary" size="sm" onClick={recarregar}>
            Tentar de novo
          </Button>
        }
      >
        {erro.mensagem}
      </Alert>
    )
  }
  if (vazio) return <EmptyState title={tituloVazio}>{mensagemVazia}</EmptyState>
  return children
}
