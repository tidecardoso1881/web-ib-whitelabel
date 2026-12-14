import { useParams } from 'react-router'
import { ConsultaEstado } from '@/components/feedback/ConsultaEstado'
import { useConsulta, useSession } from '@/servicos/react'
import { servicos } from '@/servicos'
import { CreditoLayout } from '../comum/CreditoLayout'
import { FormularioContratacao } from './FormularioContratacao'

export function ContratacaoPage() {
  const { simulacaoId = '' } = useParams()
  const conta = useSession()?.accountId ?? ''
  const consulta = useConsulta(
    conta && simulacaoId ? ['credito', simulacaoId] : null,
    () => servicos.credito.obterSimulacao({ conta, simulacaoId }),
    [conta, simulacaoId],
  )
  const simulacao = consulta.dados

  return (
    <CreditoLayout titulo="Contratação de crédito">
      <ConsultaEstado
        {...consulta}
        vazio={!simulacao}
        erro={consulta.erro?.codigo === 'nao-encontrado' ? null : consulta.erro}
        tituloVazio="Simulação não encontrada"
        mensagemVazia="Volte a Crédito e faça uma nova simulação."
      >
        {simulacao && <FormularioContratacao key={simulacao.id} simulacao={simulacao} />}
      </ConsultaEstado>
    </CreditoLayout>
  )
}
