import type { RouteObject } from 'react-router'
import { AreaLayout, EmBreveInterno } from '@/components/layout/AreaLayout'
import { cobrancaPath } from './comum/rotasCobranca'
import { DdaPage } from './dda/DdaPage'
import { EmissaoPage } from './emissao/EmissaoPage'
import { GestaoPage } from './gestao/GestaoPage'
import { InstrucoesPage } from './instrucoes/InstrucoesPage'
import { LinkPagamentoPage } from './link/LinkPagamentoPage'
import { PagadoresPage } from './pagadores/PagadoresPage'
import { PainelCobrancaPage } from './painel/PainelCobrancaPage'

export { PainelCobrancaPage as CobrancaPage }

function ExtraCobranca({ titulo }: { titulo: string }) {
  return (
    <AreaLayout
      title={titulo}
      crumbs={[
        { label: 'Início', to: '/banco' },
        { label: 'Cobrança', to: cobrancaPath },
        { label: titulo },
      ]}
    >
      <EmBreveInterno
        feature={titulo}
        voltar={{ label: 'Voltar para Cobrança', to: cobrancaPath }}
      />
    </AreaLayout>
  )
}

export const cobrancaRoutes: RouteObject = {
  path: 'cobranca',
  children: [
    { index: true, element: <PainelCobrancaPage /> },
    { path: 'emissao', element: <EmissaoPage /> },
    { path: 'gestao/:id?', element: <GestaoPage /> },
    { path: 'instrucoes', element: <InstrucoesPage /> },
    { path: 'planilha', element: <ExtraCobranca titulo="Emissão por planilha" /> },
    { path: 'pagadores', element: <PagadoresPage /> },
    { path: 'link-de-pagamento', element: <LinkPagamentoPage /> },
    { path: 'dda', element: <DdaPage /> },
  ],
}
