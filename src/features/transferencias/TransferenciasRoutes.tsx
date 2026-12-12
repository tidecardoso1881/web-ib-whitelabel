import type { RouteObject } from 'react-router'
import { AreaEmConstrucao } from '@/components/layout/AreaLayout'

export function TransferenciasPage() {
  return <AreaEmConstrucao titulo="Transferências e pagamentos" />
}

export function TedPage() {
  return (
    <AreaEmConstrucao
      titulo="Transferir por TED"
      area={{ label: 'Transferências e pagamentos', to: '/banco/transferencias' }}
    />
  )
}

export function TefPage() {
  return (
    <AreaEmConstrucao
      titulo="Transferir por TEF"
      area={{ label: 'Transferências e pagamentos', to: '/banco/transferencias' }}
    />
  )
}

export const transferenciasRoutes: RouteObject = {
  path: 'transferencias',
  children: [
    { index: true, element: <TransferenciasPage /> },
    { path: 'ted', element: <TedPage /> },
    { path: 'tef', element: <TefPage /> },
  ],
}
