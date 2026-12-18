import { detectChaveTipo } from '@ib/contratos/chavePix'
import type { Lancamento } from '@ib/contratos/lancamentos'
import { z } from 'zod'
export const chavePix = z
  .string()
  .trim()
  .max(100)
  .refine((v) => !!detectChaveTipo(v))
export const valorPix = z
  .string()
  .trim()
  .regex(/^\d{1,10}(,\d{1,2})?$/)
  .transform((v) => Number(v.replace(',', '.')))
  .pipe(z.number().positive())
export function hoje() {
  return new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Sao_Paulo' }).format(new Date())
}
export function deslocar(data: string, dias: number) {
  const d = new Date(data)
  d.setUTCDate(d.getUTCDate() + dias)
  return d.toISOString().slice(0, 10)
}
export function dataPagamento(texto: string, inicio: string, fim: string) {
  const data = texto.split('/').reverse().join('-')
  return z.iso.date().safeParse(data).success && data >= inicio && data <= fim ? data : null
}
export function fluxo(itens: Lancamento[], periodo: number, fim = hoje()) {
  const dias = Array.from({ length: periodo }, (_, i) => ({
    data: deslocar(fim, i + 1 - periodo),
    entrada: 0,
    saida: 0,
  }))
  let recebidos = 0,
    enviados = 0,
    entradas = 0,
    saidas = 0
  for (const item of itens) {
    if (item.canal !== 'Pix' || item.status !== 'efetivado') continue
    const dia = dias.find((d) => d.data === item.data.slice(0, 10))
    if (!dia) continue
    const centavos = Math.round(Math.abs(item.valor) * 100)
    if (item.valor > 0) {
      dia.entrada += centavos
      entradas += centavos
      recebidos++
    }
    if (item.valor < 0) {
      dia.saida += centavos
      saidas += centavos
      enviados++
    }
  }
  return {
    dias,
    recebidos,
    enviados,
    entradas: entradas / 100,
    saidas: saidas / 100,
    saldo: (entradas - saidas) / 100,
  }
}
export interface Contato {
  nome: string
  chave: string
  canal: 'Pix' | 'TEF' | 'TED'
}
export const contatos: Contato[] = [
  { nome: 'Marina Duarte', chave: 'marina@example.com', canal: 'Pix' },
  { nome: 'Nova Rota', chave: '23456-7', canal: 'TEF' },
  { nome: 'Ateliê Verde', chave: '34567-8', canal: 'TED' },
  { nome: 'Estúdio Nuvem', chave: 'nuvem@example.com', canal: 'Pix' },
  { nome: 'Lucas Vale', chave: 'vale@example.com', canal: 'Pix' },
  { nome: 'Oficina do Lago', chave: 'oficina@example.com', canal: 'Pix' },
]
export const codigo = '000201010212BR.GOV.BCB.PIX-DEMO-ATELIE-VERDE-001'
export const limitePix = 10000
