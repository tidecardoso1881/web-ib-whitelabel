import { differenceInCalendarMonths } from 'date-fns'
import { z } from 'zod'
import { dataIso, diaUtil, vencimentosMensais } from '@/features/cobranca/comum/regrasBoleto'
import {
  dadosEmissaoBoletoSchema,
  encargosBoletoSchema,
  type DadosEmissaoBoleto,
  type EncargosBoleto,
  type NovoPagador,
  type Pagador,
  type TipoBoleto,
} from '@/servicos/contratos/cobranca'

export const etapasEmissao = ['Pagador', 'Cobrança', 'Encargos', 'Revisão'] as const

/**
 * Pagadores da busca: os da consulta mais os que esta tela acabou de salvar. A consulta só
 * traz o pagador novo depois de recarregar (cada chamada do serviço leva tempo), então quem
 * escolhe "Emitir outro" logo em seguida não pode ficar sem ele. O que a consulta já trouxe
 * vale no lugar do salvo (mesmo id) e a lista não é recriada quando não há nada a juntar.
 */
export function pagadoresComSalvos(pagadores: Pagador[], salvos: Pagador[]): Pagador[] {
  const ids = new Set(pagadores.map((pagador) => pagador.id))
  const faltam = salvos.filter((pagador) => !ids.has(pagador.id))
  return faltam.length > 0 ? [...pagadores, ...faltam] : pagadores
}

export const tiposCobranca: Record<TipoBoleto, string> = {
  simples: 'Simples',
  parcelado: 'Parcelado',
  recorrente: 'Recorrente mensal',
}

export const camposNovoPagador = [
  { chave: 'nome', rotulo: 'Nome ou razão social', maxLength: 100, autoComplete: 'name' },
  { chave: 'documento', rotulo: 'CPF ou CNPJ', maxLength: 18 },
  { chave: 'email', rotulo: 'E-mail', maxLength: 120, autoComplete: 'email', inputMode: 'email' },
  { chave: 'cep', rotulo: 'CEP', maxLength: 9, autoComplete: 'postal-code', inputMode: 'numeric' },
  { chave: 'endereco', rotulo: 'Endereço', maxLength: 180, autoComplete: 'street-address' },
] as const

export const pagadorVazio: NovoPagador = {
  nome: '',
  documento: '',
  email: '',
  cep: '',
  endereco: '',
}

export const mensagensPagador: Record<keyof NovoPagador, string> = {
  nome: 'Informe um nome com pelo menos 3 caracteres.',
  documento: 'Confira o CPF ou CNPJ.',
  email: 'Informe um e-mail válido.',
  cep: 'Informe um CEP de 8 números.',
  endereco: 'Informe um endereço com pelo menos 3 caracteres.',
}

export interface CamposCobranca {
  cedenteId: string
  tipo: TipoBoleto
  valor: string
  vencimento?: Date
  descricao: string
  parcelas: number
  fim?: Date
}

export const cobrancaVazia: CamposCobranca = {
  cedenteId: '',
  tipo: 'simples',
  valor: '',
  descricao: '',
  parcelas: 2,
}

export const percentual = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2 })

export function lerPercentual(texto: string) {
  if (!/^\d{1,2}(?:[,.]\d{1,2})?$/.test(texto)) return Number.NaN
  return Number(texto.replace(',', '.'))
}

export function criarEncargos(
  juros: string,
  multa: string,
  desconto: string,
  descontoAte: Date | undefined,
): EncargosBoleto {
  return {
    juros: lerPercentual(juros),
    multa: lerPercentual(multa),
    desconto: lerPercentual(desconto),
    descontoAte: descontoAte ? dataIso(descontoAte) : undefined,
  }
}

export const validacaoCobranca = z.object({
  cedenteId: z.string().min(1, 'Selecione um cedente.'),
  valor: z
    .number()
    .min(1, 'Informe pelo menos R$ 1,00.')
    .max(99_999_999.99, 'Informe um valor menor.'),
  vencimento: z
    .string()
    .refine((valor) => valor >= dataIso(), 'Informe uma data a partir de hoje.')
    .refine(diaUtil, 'Escolha um dia útil.'),
  descricao: z.string().trim().min(1, 'Informe a descrição.').max(180),
})

export const mensagensEncargos: Record<keyof EncargosBoleto, string> = {
  juros: 'Informe juros entre 0% e 1% ao mês.',
  multa: 'Informe uma multa entre 0% e 2%.',
  desconto: 'Informe um desconto entre 0% e 99%.',
  descontoAte: 'Informe uma data de desconto até o primeiro vencimento.',
}

export function quantidadeRecorrencias(inicio: Date, fim: Date) {
  const meses = differenceInCalendarMonths(fim, inicio)
  if (meses < 0 || meses >= 120) return 0
  return vencimentosMensais(dataIso(inicio), meses + 1).filter((dia) => dia <= dataIso(fim)).length
}

export function criarTitulos(
  dados: Omit<DadosEmissaoBoleto, 'encargos'>,
  quantidade: number,
  encargos: EncargosBoleto,
): DadosEmissaoBoleto[] {
  const centavos = Math.round(dados.valor * 100)
  const fracao = Math.floor(centavos / quantidade)
  const resto = centavos % quantidade
  return vencimentosMensais(dados.vencimento, quantidade).map((vencimento, indice) => ({
    ...dados,
    vencimento,
    valor: dados.tipo === 'parcelado' ? (fracao + Number(indice < resto)) / 100 : dados.valor,
    encargos,
  }))
}

export function validarEncargos(encargos: EncargosBoleto, vencimento: string) {
  const validacao = encargosBoletoSchema.safeParse(encargos)
  if (!validacao.success) return validacao.error.issues
  const validaVencimento = dadosEmissaoBoletoSchema.safeParse({
    cedenteId: 'cedente',
    valor: 1,
    tipo: 'simples',
    descricao: 'Validação',
    vencimento,
    encargos,
  })
  return validaVencimento.success ? [] : validaVencimento.error.issues
}
