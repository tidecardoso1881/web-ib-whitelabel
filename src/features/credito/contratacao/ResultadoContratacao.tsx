import { Lock } from 'lucide-react'
import { Link } from 'react-router'
import { Alert } from '@/components/feedback/Alert'
import { useRecurso, useRotaLiberada } from '@/config/useRecurso'
import type { ContratoCredito } from '@/servicos/contratos/credito'
import { assinaturasPath, contratoPath } from '../comum/routes'
import { ComprovanteContratacao } from './ComprovanteContratacao'

interface ResultadoContratacaoProps {
  contrato: ContratoCredito
}

interface LinkResultadoProps {
  to: string
  label: string
}

function LinkResultado({ to, label }: LinkResultadoProps) {
  const liberado = useRotaLiberada(to)
  return (
    <Link
      to={to}
      className="inline-flex items-center gap-1.5 rounded-sm text-body text-brand-primary underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-line-focus"
    >
      {label}
      {!liberado && (
        <>
          <Lock aria-hidden className="size-4" />
          <span className="sr-only"> (bloqueado na demonstração)</span>
        </>
      )}
    </Link>
  )
}

export function ResultadoContratacao({ contrato }: ResultadoContratacaoProps) {
  const { recurso: aprovacoes } = useRecurso('aprovacoes')

  switch (contrato.status) {
    case 'aguardando-assinaturas':
      return (
        <Alert
          title="Aguardando assinaturas"
          action={<LinkResultado to={assinaturasPath(contrato.id)} label="Ver assinaturas" />}
        >
          O crédito será liberado após a assinatura dos representantes.
        </Alert>
      )
    case 'aguardando-aprovacao':
      return (
        <Alert
          title="Enviado para aprovação"
          action={<LinkResultado to={aprovacoes.rota} label="Ver aprovações" />}
        >
          O valor solicitado fica reservado no limite até a decisão.
        </Alert>
      )
    case 'ativo':
      return (
        <div className="flex flex-col gap-4">
          <Alert tone="sucesso" title="Crédito liberado">
            Consulte a entrada e as parcelas futuras no Extrato.
          </Alert>
          {contrato.lancamentoId && <ComprovanteContratacao contrato={contrato} />}
          <LinkResultado to={contratoPath(contrato.id)} label="Ver contrato" />
        </div>
      )
    case 'liquidado':
    case 'reprovado':
      return (
        <Alert
          title={contrato.status === 'liquidado' ? 'Contrato liquidado' : 'Crédito reprovado'}
          action={<LinkResultado to={contratoPath(contrato.id)} label="Ver contrato" />}
        />
      )
  }
}
