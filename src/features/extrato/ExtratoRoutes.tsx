import type { RouteObject } from 'react-router'
import { ExtratoPage } from './ExtratoPage'
import { ExtratoComprovantePage } from './comprovante/ExtratoComprovantePage'

export const EXTRATO_PATH = '/banco/extrato'

export const extratoRoutes: RouteObject = {
  path: 'extrato',
  children: [
    { index: true, element: <ExtratoPage /> },
    {
      path: 'comprovante/:id',
      element: <ExtratoComprovantePage extratoPath={EXTRATO_PATH} />,
    },
  ],
}
