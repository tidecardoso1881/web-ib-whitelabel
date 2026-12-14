import { Navigate, type RouteObject } from 'react-router'
import { AreaEmConstrucao } from '@/components/layout/AreaLayout'
import { AcessosPage } from './acessos/AcessosPage'
import { DadosPage } from './dados/DadosPage'
import { NotificacoesPage } from './notificacoes/NotificacoesPage'
import { PerfilPage } from './perfil/PerfilPage'
import { contaMenu } from './rotas'
import { SegurancaPage } from './seguranca/SegurancaPage'

export function DocumentosPage() {
  return (
    <AreaEmConstrucao titulo="Documentos" area={{ label: 'Minha conta', to: '/banco/conta' }} />
  )
}

/**
 * Rotas de /banco/conta (P13). Cada tela fica na pasta do agente que cuida dela; o bloqueio
 * de recurso vem do `RecursoPorRota` do router (ids conta.perfil, conta.dados, ...).
 */
export const contaRoutes: RouteObject = {
  path: 'conta',
  children: [
    { index: true, element: <Navigate to={contaMenu.perfil.path} replace /> },
    { path: 'perfil', element: <PerfilPage /> },
    { path: 'dados', element: <DadosPage /> },
    { path: 'seguranca', element: <SegurancaPage /> },
    { path: 'acessos', element: <AcessosPage /> },
    { path: 'notificacoes', element: <NotificacoesPage /> },
    { path: 'documentos', element: <DocumentosPage /> },
  ],
}
