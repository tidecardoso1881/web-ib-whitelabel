import type { RouteObject } from 'react-router'
import { Tabs } from '@/components/controls/Tabs'
import { AreaLayout } from '@/components/layout/AreaLayout'
import { useSession } from '@/servicos/react'
import { CobrancaPendenciasPage } from './cobranca/CobrancaPendenciasPage'
import { HistoricoPage } from './historico/HistoricoPage'
import { PendentesPage } from './pendentes/PendentesPage'

export function AprovacoesPage() {
  const conta = useSession()?.accountId
  return (
    <AreaLayout
      title="Aprovações"
      crumbs={[{ label: 'Início', to: '/banco' }, { label: 'Aprovações' }]}
    >
      {conta && (
        <Tabs
          key={conta}
          label="Tipos de aprovação"
          items={[
            {
              value: 'transferencias',
              label: 'Transferências e pagamentos',
              content: <PendentesPage conta={conta} />,
            },
            {
              value: 'instrucoes',
              label: 'Instruções de cobrança',
              content: <CobrancaPendenciasPage conta={conta} tipo="Instrução de cobrança" />,
            },
            {
              value: 'cedente',
              label: 'Troca de cedente',
              content: <CobrancaPendenciasPage conta={conta} tipo="Troca de cedente" />,
            },
            { value: 'historico', label: 'Histórico', content: <HistoricoPage conta={conta} /> },
          ]}
        />
      )}
    </AreaLayout>
  )
}

export const aprovacoesRoutes: RouteObject = {
  path: 'aprovacoes',
  element: <AprovacoesPage />,
}
