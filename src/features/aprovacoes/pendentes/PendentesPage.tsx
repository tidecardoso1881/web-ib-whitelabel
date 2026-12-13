import { useState } from 'react'
import { ConsultaEstado } from '@/components/feedback/ConsultaEstado'
import type { TipoPendencia } from '@/servicos/contratos/aprovacoes'
import { CartoesResumo } from '../comum/CartoesResumo'
import { ListaPendencias } from '../comum/ListaPendencias'
import { useAprovacoes } from '../comum/useAprovacoes'

interface PendentesPageProps {
  conta: string
}

export function PendentesPage({ conta }: PendentesPageProps) {
  const [tipo, setTipo] = useState<TipoPendencia | null>(null)
  const consulta = useAprovacoes(conta, { status: 'pendente' })
  const pendencias = (consulta.dados ?? []).filter(
    ({ tipo }) => tipo !== 'Instrução de cobrança' && tipo !== 'Troca de cedente',
  )
  const filtradas = tipo ? pendencias.filter((pendencia) => pendencia.tipo === tipo) : pendencias
  const tituloVazio =
    tipo && pendencias.length ? 'Nenhuma pendência deste tipo' : 'Nada esperando a sua aprovação'

  return (
    <ConsultaEstado {...consulta}>
      <div className="flex min-w-0 flex-col gap-4">
        <CartoesResumo pendencias={pendencias} tipo={tipo} onChange={setTipo} />
        <ListaPendencias
          key={conta}
          conta={conta}
          pendencias={filtradas}
          permitirLote
          tituloVazio={tituloVazio}
        />
      </div>
    </ConsultaEstado>
  )
}
