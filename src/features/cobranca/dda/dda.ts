import { dataIso } from '@/features/cobranca/comum/regrasBoleto'
import type { BoletoDda } from '@/servicos/contratos/dda'

export const situacoesDda = [
  { value: 'a-vencer', label: 'A vencer', tone: 'neutro' },
  { value: 'vence-hoje', label: 'Vence hoje', tone: 'atencao' },
  { value: 'vencido', label: 'Vencido', tone: 'erro' },
  { value: 'pago', label: 'Pago', tone: 'sucesso' },
  { value: 'em-aprovacao', label: 'Em aprovação', tone: 'info' },
] as const satisfies readonly { value: BoletoDda['situacao']; label: string; tone: string }[]

export interface FiltrosDda {
  inicio?: Date
  fim?: Date
  situacao?: BoletoDda['situacao']
}

export function podePagarDda({ situacao }: BoletoDda) {
  return situacao !== 'pago' && situacao !== 'em-aprovacao'
}

export const idBoletoDda = (boleto: BoletoDda) => boleto.id
export const rotuloBoletoDda = (boleto: BoletoDda) => `boleto de ${boleto.beneficiario}`

export function valorBoletosDda(boletos: readonly BoletoDda[]) {
  return boletos.reduce((centavos, boleto) => centavos + Math.round(boleto.valor * 100), 0) / 100
}

const normalizar = (texto: string) =>
  texto.normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase('pt-BR').trim()

export function filtrarBoletosDda(
  boletos: readonly BoletoDda[],
  { inicio, fim, situacao }: FiltrosDda,
  busca: string,
) {
  const de = inicio && dataIso(inicio)
  const ate = fim && dataIso(fim)
  const termo = normalizar(busca)
  return boletos.filter(
    (boleto) =>
      (!de || boleto.vencimento >= de) &&
      (!ate || boleto.vencimento <= ate) &&
      (!situacao || boleto.situacao === situacao) &&
      (!termo || normalizar(boleto.beneficiario).includes(termo)),
  )
}
