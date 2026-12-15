import { OfertasCredito } from '@ib/ui/data/OfertasCredito'
import { useNavigate } from 'react-router'
import { ConsultaEstado } from '@ib/ui/feedback/ConsultaEstado'
import { useRecurso } from '@/config/useRecurso'
import { formatarTaxa } from '@/features/credito/comum/calculoCredito'
import { CreditoLayout } from '@/features/credito/comum/CreditoLayout'
import { contratosPath, simulacaoPath } from '@/features/credito/comum/routes'
import { servicos } from '@/servicos'
import { useConsulta, useSession } from '@/servicos/react'

export function OfertasPage() {
  const conta = useSession()?.accountId ?? ''
  const consulta = useConsulta(
    conta ? ['credito', conta] : null,
    () => servicos.credito.listarOfertas({ conta }),
    [conta],
  )
  const navegar = useNavigate()

  const simulacao = useRecurso('credito.simulacao')
  const contratos = useRecurso('credito.contratos')
  const resumo = consulta.dados

  return (
    <CreditoLayout titulo="Crédito">
      <ConsultaEstado
        {...consulta}
        vazio={!resumo?.ofertas.length}
        tituloVazio="Nenhuma oferta disponível"
      >
        {resumo && (
          <OfertasCredito
            resumo={{
              ...resumo,
              ofertas: resumo.ofertas.map((oferta) => ({
                ...oferta,
                taxa: formatarTaxa(oferta.taxaMensal, 'a.m.'),
              })),
            }}
            contratosLiberados={contratos.liberado}
            simulacaoLiberada={simulacao.liberado}
            onContratos={() => void navegar(contratosPath())}
            onSimular={(produto) => void navegar(simulacaoPath(produto))}
          />
        )}
      </ConsultaEstado>
    </CreditoLayout>
  )
}
