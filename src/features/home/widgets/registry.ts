import type { ComponentType } from 'react'
import type { Span, WidgetId } from '../layout'
import {
  AprovacoesWidget,
  BannerCartaoWidget,
  CobrancaWidget,
  ExtratoWidget,
  LimitesWidget,
  MulticontasWidget,
  PagarWidget,
  PixWidget,
  TransferirWidget,
  type WidgetProps,
} from './widgets'

export interface WidgetDef {
  title: string
  /** Área do menu para onde a seta leva (ou o "Em breve" dela). Sem área, sem seta. */
  area?: string
  /** Texto ao lado do título (Limites: "Período diurno · 6h às 20h59", com o horário configurado). */
  subtitle?: (h: Span, dados?: WidgetProps['dados']) => string | undefined
  minH: Span
  maxH: Span
  maxW: Span
  Component: ComponentType<WidgetProps>
}

const all = { minH: 1, maxH: 3, maxW: 3 } as const
const small = { minH: 1, maxH: 1, maxW: 3 } as const

export const WIDGETS: Record<WidgetId, WidgetDef> = {
  extrato: { title: 'Extrato', area: 'extrato', ...all, Component: ExtratoWidget },
  pagar: { title: 'Pagar', area: 'transferencias', ...all, Component: PagarWidget },
  'banner-cartao': { title: 'Cartão da empresa', ...small, Component: BannerCartaoWidget },
  cobranca: { title: 'Cobrança', area: 'cobranca', ...all, Component: CobrancaWidget },
  multicontas: { title: 'Multicontas', area: 'multicontas', ...all, Component: MulticontasWidget },
  limites: {
    title: 'Limites',
    area: 'limites',
    subtitle: (h, dados) =>
      dados &&
      (h === 1
        ? `Disponíveis · ${dados.limites.periodo}`
        : `Período diurno · ${dados.limites.periodo}`),
    ...all,
    Component: LimitesWidget,
  },
  transferir: { title: 'Transferir', area: 'transferencias', ...all, Component: TransferirWidget },
  pix: { title: 'Pix', area: 'pix', ...all, Component: PixWidget },
  aprovacoes: { title: 'Aprovações', area: 'aprovacoes', ...small, Component: AprovacoesWidget },
}
