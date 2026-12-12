import {
  ArrowLeftRight,
  BadgeCheck,
  Banknote,
  Barcode,
  CalendarClock,
  ChartColumn,
  CircleDollarSign,
  CreditCard,
  FileSpreadsheet,
  FileText,
  Gauge,
  HandCoins,
  KeyRound,
  Landmark,
  LifeBuoy,
  ListChecks,
  MessageCircle,
  QrCode,
  ReceiptText,
  Send,
  ShieldCheck,
  Wallet,
} from 'lucide-react'
import type { Shortcut } from '@/components/actions/ShortcutStrip'

const s = (area: string, list: [string, string, Shortcut['icon'], boolean?][]): Shortcut[] =>
  list.map(([id, label, icon, isNew]) => ({
    id,
    label,
    icon,
    isNew,
    to: `/banco/em-breve/${area}`,
  }))

/** Atalhos de cada área (tarefas mais comuns de um banco PJ). Textos próprios, genéricos. */
export const areaShortcuts: Record<string, Shortcut[]> = {
  pix: s('pix', [
    ['pagar', 'Pagar com Pix', Send],
    ['qr', 'Ler QR code', QrCode],
    ['cobrar', 'Cobrar com QR code', CircleDollarSign],
    ['chaves', 'Minhas chaves', KeyRound],
    ['agendar', 'Pix agendado', CalendarClock, true],
  ]),
  transferencias: s('transferencias', [
    ['transferir', 'Nova transferência', ArrowLeftRight],
    ['boleto', 'Pagar boleto', Barcode],
    ['tributos', 'Pagar tributos', Landmark],
    ['lote', 'Pagamento em lote', FileSpreadsheet, true],
    ['agendados', 'Agendados', CalendarClock],
  ]),
  cobranca: s('cobranca', [
    ['emitir', 'Emitir boleto', ReceiptText],
    ['carteira', 'Carteira', Wallet],
    ['remessa', 'Arquivo de remessa', FileSpreadsheet],
    ['relatorios', 'Relatórios', ChartColumn, true],
  ]),
  extrato: s('extrato', [
    ['movimentacoes', 'Movimentações', ListChecks],
    ['comprovantes', 'Comprovantes', FileText],
    ['futuros', 'Lançamentos futuros', CalendarClock],
    ['exportar', 'Exportar extrato', FileSpreadsheet],
  ]),
  aprovacoes: s('aprovacoes', [
    ['pendentes', 'Pendentes', ListChecks],
    ['aprovadas', 'Aprovadas', BadgeCheck],
    ['regras', 'Regras de aprovação', ShieldCheck],
  ]),
  cartoes: s('cartoes', [
    ['meus', 'Meus cartões', CreditCard],
    ['pedir', 'Pedir cartão', BadgeCheck, true],
    ['faturas', 'Faturas', ReceiptText],
  ]),
  limites: s('limites', [
    ['ver', 'Meus limites', Gauge],
    ['ajustar', 'Ajustar limite', ShieldCheck],
    ['horarios', 'Horários', CalendarClock],
  ]),
  multicontas: s('multicontas', [
    ['contas', 'Minhas contas', Wallet],
    ['consolidado', 'Saldo consolidado', ChartColumn],
    ['mover', 'Mover entre contas', ArrowLeftRight],
  ]),
  tarifas: s('tarifas', [
    ['pacote', 'Meu pacote', Banknote],
    ['cobradas', 'Tarifas cobradas', ReceiptText],
  ]),
  credito: s('credito', [
    ['ofertas', 'Ofertas de crédito', HandCoins, true],
    ['contratos', 'Meus contratos', FileText],
    ['antecipar', 'Antecipar recebíveis', CircleDollarSign],
  ]),
  ajuda: s('ajuda', [
    ['duvidas', 'Dúvidas comuns', LifeBuoy],
    ['falar', 'Falar com a gente', MessageCircle],
  ]),
}
