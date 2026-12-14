import { useContext } from 'react'
import { Outlet } from 'react-router'
import { Toaster } from '@/components/feedback/Toaster'
import { ToastContext } from '@/components/feedback/toastContext'

/**
 * Área do Pix dentro do banco (/banco/pix/*). Garante os avisos rápidos (toast) para
 * todas as telas do Pix: usa os do portal quando existem, senão traz os seus.
 */
export function PixLayout() {
  const portalToasts = useContext(ToastContext)
  const content = (
    <div className="flex flex-col gap-6">
      <Outlet />
    </div>
  )
  return portalToasts ? content : <Toaster position="top">{content}</Toaster>
}
