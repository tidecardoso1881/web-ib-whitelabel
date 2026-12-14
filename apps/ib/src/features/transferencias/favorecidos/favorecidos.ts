import { nomeBanco } from '@/features/transferencias/comum/destino'
import { onlyDigits } from '@/lib/cpf'
import { servicos } from '@/servicos'
import type { Favorecido } from '@/servicos/contratos/favorecidos'

export async function consultarFavorecidos(conta: string) {
  const tamanho = 100
  const primeira = await servicos.favorecidos.listar({ conta, tamanho })
  const restantes = Math.max(0, Math.ceil(primeira.total / tamanho) - 1)
  const paginas = await Promise.all(
    Array.from({ length: restantes }, (_, i) =>
      servicos.favorecidos.listar({ conta, tamanho, pagina: i + 2 }),
    ),
  )
  return [primeira, ...paginas].flatMap(({ itens }) => itens).reverse()
}

function normalizar(texto: string) {
  return texto.normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase('pt-BR').trim()
}

export function correspondeBusca(favorecido: Favorecido, busca: string) {
  const termo = normalizar(busca)
  const campos = [
    favorecido.nome,
    favorecido.apelido ?? '',
    favorecido.documento,
    onlyDigits(favorecido.documento),
    nomeBanco(favorecido.banco),
    favorecido.agencia,
    favorecido.conta,
  ]
  return campos.some((campo) => normalizar(campo).includes(termo))
}

export function csvFavorecidos(favorecidos: Favorecido[]) {
  const escapar = (campo: string) => {
    const texto = /^\s*[=+@-]/.test(campo) ? `'${campo}` : campo
    return `"${texto.replaceAll('"', '""')}"`
  }
  const linhas = [
    ['Nome', 'Documento', 'Banco', 'Agência', 'Conta'],
    ...favorecidos.map(({ nome, documento, banco, agencia, conta }) => [
      nome,
      documento,
      nomeBanco(banco),
      agencia,
      conta,
    ]),
  ]
  return linhas.map((linha) => linha.map(escapar).join(';')).join('\r\n')
}
