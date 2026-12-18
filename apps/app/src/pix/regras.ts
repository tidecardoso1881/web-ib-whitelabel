import { detectChaveTipo } from '@ib/contratos/chavePix'
import type { Lancamento } from '@ib/contratos/lancamentos'
import { z } from 'zod'
import { dia as dataDoDia, reais } from '../formatar'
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
export type Fluxo = ReturnType<typeof fluxo>
export interface Ponto {
  x: number
  y: number
}
export interface Trecho {
  /** Centro do trecho, onde a View fina é posicionada. */
  x: number
  y: number
  comprimento: number
  /** Giro em radianos, no sentido horário da tela (y cresce para baixo). */
  angulo: number
}
/** Maior valor entre entradas e saídas. Nunca é menor que 1, para o período vazio não dividir por zero. */
export function picoFluxo(dias: Fluxo['dias']) {
  return Math.max(1, ...dias.flatMap((d) => [d.entrada, d.saida]))
}
/**
 * Um ponto por dia, espaçados igualmente de 0 a `largura`. O valor 0 fica na base e o `pico` no topo;
 * `margem` reserva espaço em cima e embaixo para a espessura da linha não ser cortada.
 */
export function pontosSerie(
  valores: number[],
  largura: number,
  altura: number,
  pico: number,
  margem = 0,
): Ponto[] {
  const util = altura - 2 * margem
  const topo = Math.max(1, pico)
  return valores.map((valor, i) => ({
    x: valores.length > 1 ? (i * largura) / (valores.length - 1) : largura / 2,
    y: margem + util * (1 - Math.min(valor, topo) / topo),
  }))
}
/** Segmento entre dois pontos: centro, distância e ângulo de giro. */
export function trecho(a: Ponto, b: Ponto): Trecho {
  const dx = b.x - a.x
  const dy = b.y - a.y
  return {
    x: (a.x + b.x) / 2,
    y: (a.y + b.y) / 2,
    comprimento: Math.hypot(dx, dy),
    angulo: Math.atan2(dy, dx),
  }
}
export function trechos(pontos: Ponto[]) {
  return pontos.slice(1).map((ponto, i) => trecho(pontos[i], ponto))
}
/**
 * Índices dos dias que levam data e linha vertical: no máximo `maximo`, espaçados igualmente,
 * sempre com o primeiro e o último dia, e só quantos rótulos de `rotulo` de largura couberem.
 */
export function marcasEixo(total: number, largura: number, rotulo: number, maximo = 7) {
  if (total < 2) return total ? [0] : []
  const quantas = Math.max(2, Math.min(total, maximo, Math.floor(largura / rotulo) + 1))
  return Array.from({ length: quantas }, (_, i) => Math.round((i * (total - 1)) / (quantas - 1)))
}
/** Posição da borda esquerda de um rótulo centrado em `x`, sem passar das bordas do gráfico. */
export function posicaoRotulo(x: number, largura: number, rotulo: number) {
  return Math.min(Math.max(x - rotulo / 2, 0), Math.max(0, largura - rotulo))
}
/** Traços de uma linha vertical tracejada: onde cada um começa e quanto mede. */
export function tracos(altura: number, traco: number, vao: number) {
  const lista: { topo: number; altura: number }[] = []
  for (let topo = 0; topo < altura; topo += traco + vao)
    lista.push({ topo, altura: Math.min(traco, altura - topo) })
  return lista
}
/** Texto que o leitor de tela lê no lugar do gráfico: período e totais. */
export function resumoFluxo({
  dias,
  entradas,
  saidas,
}: Pick<Fluxo, 'dias' | 'entradas' | 'saidas'>) {
  const de = dataDoDia(dias[0].data)
  const ate = dataDoDia(dias[dias.length - 1].data)
  const periodo = `Últimos ${dias.length} dias, de ${de} a ${ate}`
  const vazio = entradas === 0 && saidas === 0 ? ' Nenhum Pix efetivado no período.' : ''
  return `Fluxo de caixa Pix. ${periodo}. Entradas totais ${reais(entradas)}. Saídas totais ${reais(saidas)}.${vazio}`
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
