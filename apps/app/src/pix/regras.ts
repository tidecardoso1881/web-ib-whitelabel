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
 * Índices dos dias que levam data e linha vertical. O passo é constante, então as datas ficam
 * igualmente espaçadas: o menor passo em que dois rótulos de `rotulo` de largura (centrados nos
 * pontos de um gráfico de `largura`) não se tocam, com no máximo `maximo` datas. Começa sempre no
 * primeiro dia; o último só entra quando o passo cai exatamente nele.
 */
export function marcasEixo(total: number, largura: number, rotulo: number, maximo = 7) {
  if (total < 2) return total ? [0] : []
  const entre = largura / (total - 1) // distância entre dois dias vizinhos
  const passo = Math.max(1, Math.ceil(rotulo / entre), Math.ceil((total - 1) / (maximo - 1)))
  return Array.from({ length: Math.floor((total - 1) / passo) + 1 }, (_, i) => i * passo)
}
/** Um trecho da curva: de `de` até `ate`, com dois pontos de controle de Bézier cúbica. */
export interface TrechoCurva {
  de: Ponto
  c1: Ponto
  c2: Ponto
  ate: Ponto
}
/**
 * Pontos de controle da curva suave que passa por todos os `pontos` (x crescente). As inclinações
 * seguem o método monotônico (Fritsch-Carlson): a curva não passa acima do maior nem abaixo do
 * menor ponto vizinho, então nunca sai da base nem do topo do gráfico.
 */
export function curvaSuave(pontos: Ponto[]): TrechoCurva[] {
  const n = pontos.length
  if (n < 2) return []
  const dx = pontos.slice(1).map((p, i) => p.x - pontos[i].x)
  const sec = pontos.slice(1).map((p, i) => (p.y - pontos[i].y) / dx[i])
  const m = pontos.map((_, i) => {
    if (i === 0) return sec[0]
    if (i === n - 1) return sec[n - 2]
    if (sec[i - 1] * sec[i] <= 0) return 0
    const w1 = 2 * dx[i] + dx[i - 1]
    const w2 = dx[i] + 2 * dx[i - 1]
    return (w1 + w2) / (w1 / sec[i - 1] + w2 / sec[i])
  })
  for (let i = 0; i < n - 1; i++) {
    if (sec[i] === 0) m[i] = m[i + 1] = 0
    else {
      const a = m[i] / sec[i]
      const b = m[i + 1] / sec[i]
      const r = Math.hypot(a, b)
      if (r > 3) {
        m[i] = (3 * a * sec[i]) / r
        m[i + 1] = (3 * b * sec[i]) / r
      }
    }
  }
  return dx.map((w, i) => ({
    de: pontos[i],
    c1: { x: pontos[i].x + w / 3, y: pontos[i].y + (m[i] * w) / 3 },
    c2: { x: pontos[i + 1].x - w / 3, y: pontos[i + 1].y - (m[i + 1] * w) / 3 },
    ate: pontos[i + 1],
  }))
}
/** Pontos sobre a curva, a cada `passo` pontos de largura no máximo, para desenhar com trechos curtos. */
export function amostrarCurva(pontos: Ponto[], passo = 3): Ponto[] {
  if (pontos.length < 2) return pontos
  const lista: Ponto[] = [pontos[0]]
  for (const { de, c1, c2, ate } of curvaSuave(pontos)) {
    const partes = Math.max(1, Math.ceil((ate.x - de.x) / passo))
    for (let i = 1; i <= partes; i++) {
      const t = i / partes
      const u = 1 - t
      const f = (a: number, b: number, c: number, d: number) =>
        u * u * u * a + 3 * u * u * t * b + 3 * u * t * t * c + t * t * t * d
      lista.push({ x: f(de.x, c1.x, c2.x, ate.x), y: f(de.y, c1.y, c2.y, ate.y) })
    }
  }
  return lista
}
/** Saldo líquido do período em reais, com sinal: entradas menos saídas, sem sobra de centavos. */
export function saldoLiquido(entradas: number, saidas: number) {
  return Math.round((entradas - saidas) * 100) / 100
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
