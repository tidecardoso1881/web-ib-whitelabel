import { Navigate } from 'react-router'
import { modoAdmin } from '@/config/recursos'
import { AdminRecursosPage } from './AdminRecursosPage'

/** Só o modo administrador (VITE_MODO_ADMIN=true) abre a página; sem ele, volta para a Início. */
export function AdminRecursosRoute() {
  return modoAdmin() ? <AdminRecursosPage /> : <Navigate to="/banco" replace />
}
