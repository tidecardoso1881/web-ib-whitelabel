import { useParams } from 'react-router'
import { ConsultaEstado } from '@/components/feedback/ConsultaEstado'
import { servicos } from '@/servicos'
import { useConsulta, useSession } from '@/servicos/react'
import { CreditoLayout } from '../comum/CreditoLayout'
import { ResultadoContratacao } from '../contratacao/ResultadoContratacao'
import { OrdemAssinaturas } from './OrdemAssinaturas'

export function AssinaturasPage() {
  const { contratoId = '' } = useParams()
  const conta = useSession()?.accountId ?? ''
  const consulta = useConsulta(
    conta && contratoId ? ['credito', contratoId] : null,
    () => servicos.credito.obterContrato({ conta, contratoId }),
    [conta, contratoId],
  )
  const contrato = consulta.dados

  return (
    <CreditoLayout titulo="Assinaturas do contrato">
      <ConsultaEstado
        {...consulta}
        vazio={!contrato}
        erro={consulta.erro?.codigo === 'nao-encontrado' ? null : consulta.erro}
        tituloVazio="Contrato não encontrado"
        mensagemVazia="Volte a Crédito e consulte os contratos da conta."
      >
        {contrato && (
          <>
            {contrato.status !== 'aguardando-assinaturas' && (
              <ResultadoContratacao contrato={contrato} />
            )}
            <OrdemAssinaturas contrato={contrato} />
          </>
        )}
      </ConsultaEstado>
    </CreditoLayout>
  )
}
