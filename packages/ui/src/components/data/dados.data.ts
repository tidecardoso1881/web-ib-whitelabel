/** Dados fictícios das demonstrações de Dados (nenhum nome ou documento real). */

export interface Boleto {
  id: string
  nossoNumero: string
  emissao: Date
  usuario: string
  valor: number
}

const nomes = ['Ana Ribeiro', 'Bruno Costa', 'Carla Mendes', 'Diego Alves', 'Elisa Rocha']

export const boletos: Boleto[] = Array.from({ length: 32 }, (_, i) => ({
  id: String(i + 1),
  nossoNumero: `${String(10_000_000_000 + i * 7_919).padStart(11, '0')}-${i % 10}`,
  emissao: new Date(2026, 10, 1 + (i % 28), 9 + (i % 8), (i * 13) % 60),
  usuario: nomes[i % nomes.length],
  valor: 150 + ((i * 97) % 40) * 25.5,
}))

export interface ResumoLinha {
  id: string
  situacao: string
  quantidade: number
  valor: number
}

export const resumo: ResumoLinha[] = [
  { id: 'registrados', situacao: 'Registrados', quantidade: 1000, valor: 184_000 },
  { id: 'a-vencer', situacao: 'A vencer', quantidade: 400, valor: 58_880 },
  { id: 'vencidos', situacao: 'Vencidos', quantidade: 50, valor: 14_720 },
  { id: 'cancelados', situacao: 'Cancelados', quantidade: 100, valor: 22_080 },
  { id: 'pagos', situacao: 'Pagos', quantidade: 450, valor: 88_320 },
]

export const brl = (v: number) =>
  v.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

export const pct = (part: number, total: number) => `${Math.round((part / total) * 100)}%`
