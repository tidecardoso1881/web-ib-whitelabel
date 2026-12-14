import type { RouteObject } from 'react-router'
import { AssinaturasPage } from './assinaturas/AssinaturasPage'
import { ContratacaoPage } from './contratacao/ContratacaoPage'
import { ContratoPage } from './contratos/ContratoPage'
import { ContratosPage } from './contratos/ContratosPage'
import { OfertasPage } from './ofertas/OfertasPage'
import { SimulacaoPage } from './simulacao/SimulacaoPage'

export function CreditoPage() {
  return <OfertasPage />
}

export const creditoRoutes: RouteObject = {
  path: 'credito',
  children: [
    { index: true, element: <CreditoPage /> },
    { path: 'simulacao/:produto', element: <SimulacaoPage /> },
    { path: 'contratacao/:simulacaoId', element: <ContratacaoPage /> },
    { path: 'contratacao/assinaturas/:contratoId', element: <AssinaturasPage /> },
    { path: 'contratos', element: <ContratosPage /> },
    { path: 'contratos/:contratoId', element: <ContratoPage /> },
  ],
}
