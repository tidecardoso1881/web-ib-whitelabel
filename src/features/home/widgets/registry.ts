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
  minH: Span
  maxH: Span
  maxW: Span
  Component: ComponentType<WidgetProps>
}

export const WIDGETS: Record<WidgetId, WidgetDef> = {
  extrato: {
    title: 'Extrato',
    area: 'extrato',
    minH: 1,
    maxH: 3,
    maxW: 3,
    Component: ExtratoWidget,
  },
  pagar: {
    title: 'Pagar',
    area: 'transferencias',
    minH: 1,
    maxH: 3,
    maxW: 3,
    Component: PagarWidget,
  },
  'banner-cartao': {
    title: 'Cartão da empresa',
    minH: 1,
    maxH: 2,
    maxW: 3,
    Component: BannerCartaoWidget,
  },
  cobranca: {
    title: 'Cobrança',
    area: 'cobranca',
    minH: 1,
    maxH: 2,
    maxW: 3,
    Component: CobrancaWidget,
  },
  multicontas: {
    title: 'Multicontas',
    area: 'multicontas',
    minH: 1,
    maxH: 2,
    maxW: 3,
    Component: MulticontasWidget,
  },
  limites: {
    title: 'Limites',
    area: 'limites',
    minH: 1,
    maxH: 2,
    maxW: 3,
    Component: LimitesWidget,
  },
  transferir: {
    title: 'Transferir',
    area: 'transferencias',
    minH: 1,
    maxH: 2,
    maxW: 3,
    Component: TransferirWidget,
  },
  pix: { title: 'Pix', area: 'pix', minH: 1, maxH: 2, maxW: 3, Component: PixWidget },
  aprovacoes: {
    title: 'Aprovações',
    area: 'aprovacoes',
    minH: 1,
    maxH: 2,
    maxW: 3,
    Component: AprovacoesWidget,
  },
}
