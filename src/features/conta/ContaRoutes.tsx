import { Navigate, type RouteObject } from 'react-router'
import { AreaEmConstrucao } from '@/components/layout/AreaLayout'
import { contaMenu } from './rotas'

const area = { label: 'Minha conta', to: '/banco/conta' }

export function PerfilPage() {
  return <AreaEmConstrucao titulo="Perfil" area={area} />
}

export function SegurancaPage() {
  return <AreaEmConstrucao titulo="Segurança" area={area} />
}

export function NotificacoesPage() {
  return <AreaEmConstrucao titulo="Notificações" area={area} />
}

export function AcessosPage() {
  return <AreaEmConstrucao titulo="Acessos" area={area} />
}

export function DadosPage() {
  return <AreaEmConstrucao titulo="Dados" area={area} />
}

export function DocumentosPage() {
  return <AreaEmConstrucao titulo="Documentos" area={area} />
}

export const contaRoutes: RouteObject = {
  path: 'conta',
  children: [
    { index: true, element: <Navigate to={contaMenu.perfil.path} replace /> },
    { path: 'perfil', element: <PerfilPage /> },
    { path: 'seguranca', element: <SegurancaPage /> },
    { path: 'notificacoes', element: <NotificacoesPage /> },
    { path: 'acessos', element: <AcessosPage /> },
    { path: 'dados', element: <DadosPage /> },
    { path: 'documentos', element: <DocumentosPage /> },
  ],
}
