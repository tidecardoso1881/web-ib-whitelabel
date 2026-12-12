import { criarLojaConta, type ContaId } from './lojaConta'

export interface Favorecido {
  id: string
  nome: string
  documento: string
  banco: string
  agencia: string
  conta: string
  tipoConta: 'corrente' | 'poupanca' | 'pagamento'
  apelido?: string
}

const exemplos: [string, string, Favorecido['tipoConta']][] = [
  ['Livraria Serra de Vidro', '001', 'corrente'],
  ['Oficina Vale de Cedro', '341', 'corrente'],
  ['Flora Três Ipês', '237', 'corrente'],
  ['Ateliê Vale Claro', '104', 'poupanca'],
  ['Gráfica Ponto de Luz', '033', 'corrente'],
  ['Estúdio Monte Azul', '260', 'pagamento'],
  ['Papelaria Fio Dourado', '001', 'corrente'],
  ['Estúdio Pedra de Luz', '077', 'pagamento'],
  ['Café Pátio das Flores', '756', 'corrente'],
  ['Armazém Colina Branca', '748', 'corrente'],
]

function documentoDemo(i: number) {
  const raiz = `31483${839 + i * 13}0001`
  const digito = (texto: string) => {
    const soma = [...texto].reverse().reduce((total, n, j) => total + Number(n) * (2 + (j % 8)), 0)
    const resto = soma % 11
    return resto < 2 ? 0 : 11 - resto
  }
  const primeiro = raiz + digito(raiz)
  return (primeiro + digito(primeiro)).replace(
    /^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/,
    '$1.$2.$3/$4-$5',
  )
}

const loja = criarLojaConta<Favorecido[]>('favorecidos', () =>
  exemplos.map(([nome, banco, tipoConta], i) => ({
    id: `fav-${i + 1}`,
    nome,
    documento: documentoDemo(i),
    banco,
    agencia: '0001',
    conta: `${20415 + i * 113}-${i}`,
    tipoConta,
  })),
)

const VAZIO: Favorecido[] = []
export const lerFavorecidos = (conta: ContaId) => loja.ler(conta) ?? VAZIO
export const useFavorecidos = (conta: ContaId) => loja.useDados(conta) ?? VAZIO

export function salvarFavorecido(
  conta: string,
  dados: Omit<Favorecido, 'id'> & { id?: string },
): Favorecido {
  const atuais = loja.ler(conta)
  if (!atuais) throw new Error('Conta da demonstração não encontrada.')
  const favorecido = { ...dados, id: dados.id ?? `fav-${crypto.randomUUID()}` }
  const existe = atuais.some((f) => f.id === favorecido.id)
  loja.gravar(
    conta,
    existe ? atuais.map((f) => (f.id === favorecido.id ? favorecido : f)) : [...atuais, favorecido],
  )
  return favorecido
}

export function removerFavorecido(conta: string, id: string) {
  const atuais = lerFavorecidos(conta)
  const proximos = atuais.filter((f) => f.id !== id)
  if (proximos.length === atuais.length) return false
  loja.gravar(conta, proximos)
  return true
}
