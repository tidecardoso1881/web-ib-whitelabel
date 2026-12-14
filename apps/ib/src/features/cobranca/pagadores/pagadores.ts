import { onlyDigits } from '@/lib/cpf'
import type { Pagador } from '@/servicos/contratos/cobranca'

function normalizar(texto: string) {
  return texto
    .trim()
    .toLocaleLowerCase('pt-BR')
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
}

export function correspondeBusca(pagador: Pagador, busca: string) {
  const termo = normalizar(busca)
  if (normalizar(pagador.nome).includes(termo)) return true
  const numeros = onlyDigits(termo)
  return (
    /^[\d./ -]+$/.test(termo) &&
    numeros.length > 0 &&
    onlyDigits(pagador.documento).includes(numeros)
  )
}

export function csvPagadores(pagadores: Pagador[]) {
  const linhas = pagadores.map(({ nome, documento, email, grupo }) => [
    nome,
    documento,
    email,
    grupo,
  ])
  return [['Pagador', 'CPF ou CNPJ', 'E-mail', 'Grupo'], ...linhas]
    .map((linha) =>
      linha
        .map((valor) => {
          const seguro = /^\s*[=+@-]/.test(valor) ? `'${valor}` : valor
          return `"${seguro.replaceAll('"', '""')}"`
        })
        .join(';'),
    )
    .join('\r\n')
}

export function baixarTabelaPagadores(pagadores: Pagador[]) {
  const arquivo = new Blob(['\uFEFF', csvPagadores(pagadores)], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(arquivo)
  const link = document.createElement('a')
  link.href = url
  link.download = 'pagadores.csv'
  link.click()
  URL.revokeObjectURL(url)
}
