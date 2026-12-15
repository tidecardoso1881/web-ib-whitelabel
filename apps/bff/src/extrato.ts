import {
  listarLancamentosSchema,
  lancamentoSchema,
  paginaLancamentosSchema,
} from '@ib/contratos/lancamentos'
import type { LancamentoCore } from '@ib/contratos/core-contas'
import { validar } from './erros.ts'
import type { ClienteCore } from './clienteCore.ts'

export function emReais(item: LancamentoCore) {
  return lancamentoSchema.parse({ ...item, valor: item.valor / 100 })
}

function normalizar(texto: string) {
  return texto
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
}

function filtros(conta: string, consulta: URLSearchParams) {
  const dados: Record<string, unknown> = Object.fromEntries(consulta)
  for (const campo of ['pagina', 'tamanho', 'min', 'max']) {
    const valor = consulta.get(campo)
    if (valor !== null && valor.trim()) dados[campo] = Number(valor)
  }
  if (consulta.has('canais'))
    dados.canais = consulta.getAll('canais').flatMap((lista) => lista.split(','))
  const futuros = consulta.get('incluirFuturosAposFim')
  if (futuros === 'true' || futuros === 'false') dados.incluirFuturosAposFim = futuros === 'true'
  return validar(listarLancamentosSchema, { ...dados, conta })
}

export async function extrato(core: ClienteCore, conta: string, consulta: URLSearchParams) {
  const {
    de,
    ate,
    canal,
    canais,
    tipo,
    status,
    movimento,
    min,
    max,
    q,
    pagina = 1,
    tamanho = 20,
  } = filtros(conta, consulta)
  const busca = q && normalizar(q)
  // O core fornece apenas movimentos efetivados, do mais recente ao mais antigo.
  const itens = (await core.lancamentos(conta, { de, ate })).filter((item) => {
    const valor = Math.abs(item.valor) / 100
    return (
      (!canal || item.canal === canal) &&
      (!canais?.length || canais.includes(item.canal)) &&
      (!tipo || item.tipo === tipo) &&
      (!status || status === item.status) &&
      movimento !== 'futuros' &&
      (movimento !== 'entradas' || item.valor >= 0) &&
      (movimento !== 'saidas' || item.valor < 0) &&
      (min === undefined || valor >= min) &&
      (max === undefined || valor <= max) &&
      (!busca ||
        normalizar(item.tipo).includes(busca) ||
        normalizar(item.contraparte).includes(busca))
    )
  })
  let entradas = 0
  let saidas = 0
  for (const { valor } of itens) {
    entradas += Math.max(0, valor)
    saidas += Math.max(0, -valor)
  }
  const inicio = (pagina - 1) * tamanho
  return paginaLancamentosSchema.parse({
    itens: itens.slice(inicio, inicio + tamanho).map(emReais),
    total: itens.length,
    pagina,
    tamanho,
    entradas: entradas / 100,
    saidas: saidas / 100,
  })
}
