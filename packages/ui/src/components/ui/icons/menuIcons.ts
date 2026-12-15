import {
  ArrowRightLeft,
  ChevronRight,
  CircleCheckBig,
  CircleDollarSign,
  CircleHelp,
  CreditCard,
  House,
  Percent,
  SlidersVertical,
  Wallet,
} from 'lucide-react'
import type { ComponentType, SVGProps } from 'react'
import { CreditoIcon, MulticontasIcon, PixIcon } from './customIcons'

export type MenuIcon = ComponentType<SVGProps<SVGSVGElement> & { size?: number | string }>

/** Ícones do menu lateral, um por épico, na ordem do Figma ("Menu lateral"). */
export const menuIcons: { id: string; label: string; Icon: MenuIcon; custom?: boolean }[] = [
  { id: 'home', label: 'Início', Icon: House },
  { id: 'pix', label: 'Pix', Icon: PixIcon, custom: true },
  { id: 'transferencias', label: 'Transferências e pagamentos', Icon: ArrowRightLeft },
  { id: 'cobranca', label: 'Cobrança', Icon: CircleDollarSign },
  { id: 'extrato', label: 'Extrato', Icon: Wallet },
  { id: 'aprovacoes', label: 'Aprovações', Icon: CircleCheckBig },
  { id: 'cartoes', label: 'Cartões', Icon: CreditCard },
  { id: 'limites', label: 'Limites', Icon: SlidersVertical },
  { id: 'multicontas', label: 'Multicontas', Icon: MulticontasIcon, custom: true },
  { id: 'tarifas', label: 'Tarifas', Icon: Percent },
  { id: 'credito', label: 'Crédito', Icon: CreditoIcon, custom: true },
  { id: 'ajuda', label: 'Ajuda', Icon: CircleHelp },
  { id: 'abrir-menu', label: 'Abrir menu', Icon: ChevronRight },
]
