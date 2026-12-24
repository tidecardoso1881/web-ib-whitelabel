import type {
  NovoCedenteCore,
  SalvarPagadorCore,
  situacaoCedenteCoreSchema,
} from '@ib/contratos/core-fundacao'
import type { z } from 'zod'
import type { Efeito } from '../../efeitos.ts'
import type { Estado } from '../../estado.ts'
import type { Contexto, Resultado } from '../../repositorio.ts'
import type { Cliente } from '../../postgres-escrita.ts'
import type { PedidoCobranca, RespostaCobranca, TabelaDeRotas } from '../roteador.ts'
import * as arquivo from './arquivo.ts'
import * as postgres from './postgres.ts'
import { filtrarPagadores, paraResposta, type PagadorGuardado } from './regras.ts'

// Rotas do cadastro da cobrança (COB-C1 e COB-C2): cedentes pela retaguarda e pagadores e grupos pelo IB.
// O servidor e o roteador já autenticaram, validaram o pedido pelo contrato, conferiram o produto e
// (nas rotas do IB) o Master da conta. Aqui só entram as regras do cadastro, pela camada de arquivo ou
// pela de Postgres, conforme o repositório em uso. O roteador carrega este arquivo sozinho.

type Armazenamento = 'arquivo' | 'postgres'
interface Operacao<T> {
  arquivo: (estado: Estado, instante: Date, quem: arquivo.Quem) => Efeito<T>
  postgres: (cliente: Cliente, instante: Date, quem: arquivo.Quem) => Promise<Efeito<T>>
}

function parametro(pedido: PedidoCobranca, nome: string) {
  const valor = pedido.parametros[nome]
  // O servidor valida o caminho pelo contrato: faltar aqui é defeito de código, nunca resposta ao cliente.
  if (valor === undefined) throw new Error('Falta o parâmetro de caminho `' + nome + '`.')
  return valor
}

const quemDe = (pedido: PedidoCobranca): arquivo.Quem => ({
  parceiro: pedido.parceiro,
  ator: pedido.contexto.ator,
})

/**
 * Escrita atômica na camada certa. `corpoNormalizado` leva o que identifica o pedido além do corpo (a
 * conta e o alvo do caminho), porque a chave de idempotência só se repete para o mesmo pedido.
 */
function escrever<T>(
  pedido: PedidoCobranca,
  contexto: Contexto,
  corpoNormalizado: unknown,
  statusOk: 200 | 201,
  operacao: Operacao<T>,
): Promise<Resultado<T>> {
  const quem = quemDe(pedido)
  const { cobranca } = pedido
  const como: Armazenamento = cobranca.armazenamento
  if (como === 'arquivo')
    return cobranca.escritaEmArquivo!.escrever(
      contexto,
      corpoNormalizado,
      statusOk,
      (estado, instante) => operacao.arquivo(estado, instante, quem),
    )
  return cobranca.escritaEmPostgres!.escrever(
    contexto,
    corpoNormalizado,
    statusOk,
    (cliente, instante) => operacao.postgres(cliente, instante, quem),
  )
}

const resposta = (resultado: Resultado<unknown>): RespostaCobranca => ({
  status: resultado.status,
  corpo: resultado.corpo,
  ...(resultado.repetida && { repetida: true }),
})

/**
 * Pagador por inteiro a partir da referência guardada (CB-62: a idempotência guarda o documento
 * mascarado, nunca o claro). Vale para a primeira resposta e para a repetida, que saem iguais.
 */
async function hidratar(pedido: PedidoCobranca, conta: string, refs: readonly PagadorGuardado[]) {
  const quem = quemDe(pedido)
  const { cobranca } = pedido
  const versoes =
    cobranca.armazenamento === 'arquivo'
      ? await cobranca.escritaEmArquivo!.ler((estado) =>
          arquivo.lerVersoes(estado, quem, conta, refs),
        )
      : await cobranca.escritaEmPostgres!.ler((cliente) =>
          postgres.lerVersoes(cliente, quem, conta, refs),
        )
  return versoes.map(paraResposta)
}

/** `status` de erro guardado (409) passa como veio; sucesso devolve o pagador por inteiro. */
async function respostaDePagadores(
  pedido: PedidoCobranca,
  conta: string,
  resultado: Resultado<PagadorGuardado | PagadorGuardado[]>,
): Promise<RespostaCobranca> {
  if (resultado.status >= 400) return resposta(resultado)
  const lista = Array.isArray(resultado.corpo) ? resultado.corpo : [resultado.corpo]
  const pagadores = await hidratar(pedido, conta, lista)
  return {
    status: resultado.status,
    corpo: Array.isArray(resultado.corpo) ? pagadores : pagadores[0],
    ...(resultado.repetida && { repetida: true }),
  }
}

// ---------- Cedentes (retaguarda) ----------
const cedentesCriar = async (pedido: PedidoCobranca) => {
  const conta = parametro(pedido, 'conta')
  const entrada = pedido.entrada as NovoCedenteCore
  // O motivo do cadastro vai na trilha como motivo da ação; o `X-Motivo`, se vier, tem a vez.
  const contexto = { ...pedido.contexto, motivo: pedido.contexto.motivo ?? entrada.motivo }
  return resposta(
    await escrever(pedido, contexto, { conta, ...entrada }, 201, {
      arquivo: (estado, instante, quem) =>
        arquivo.criarCedente(estado, instante, quem, conta, entrada),
      postgres: (cliente, instante, quem) =>
        postgres.criarCedente(cliente, instante, quem, conta, entrada),
    }),
  )
}

const cedentesSituacao = async (pedido: PedidoCobranca) => {
  const conta = parametro(pedido, 'conta')
  const id = parametro(pedido, 'id')
  const { situacao } = pedido.entrada as z.infer<typeof situacaoCedenteCoreSchema>
  return resposta(
    await escrever(pedido, pedido.contexto, { conta, cedente: id, situacao }, 200, {
      arquivo: (estado, _instante, quem) =>
        arquivo.situacaoDoCedente(estado, quem, conta, id, situacao),
      postgres: (cliente, _instante, quem) =>
        postgres.situacaoDoCedente(cliente, quem, conta, id, situacao),
    }),
  )
}

// ---------- Pagadores ----------
const pagadoresListar = async (pedido: PedidoCobranca): Promise<RespostaCobranca> => {
  const todos = await pedido.cobranca.pagadores(parametro(pedido, 'conta'))
  const filtros = pedido.filtros as { busca?: string; grupo?: string } | undefined
  return { status: 200, corpo: filtrarPagadores(todos, filtros).map(paraResposta) }
}

const pagadoresCriar = async (pedido: PedidoCobranca) => {
  const conta = parametro(pedido, 'conta')
  const entrada = pedido.entrada as SalvarPagadorCore
  const resultado = await escrever(pedido, pedido.contexto, { conta, ...entrada }, 201, {
    arquivo: (estado, instante, quem) =>
      arquivo.criarPagador(estado, instante, quem, conta, entrada),
    postgres: (cliente, instante, quem) =>
      postgres.criarPagador(cliente, instante, quem, conta, entrada),
  })
  return respostaDePagadores(pedido, conta, resultado)
}

const pagadoresAtualizar = async (pedido: PedidoCobranca) => {
  const conta = parametro(pedido, 'conta')
  const id = parametro(pedido, 'id')
  const entrada = pedido.entrada as SalvarPagadorCore
  const resultado = await escrever(
    pedido,
    pedido.contexto,
    { conta, pagador: id, ...entrada },
    200,
    {
      arquivo: (estado, instante, quem) =>
        arquivo.atualizarPagador(estado, instante, quem, conta, id, entrada),
      postgres: (cliente, instante, quem) =>
        postgres.atualizarPagador(cliente, instante, quem, conta, id, entrada),
    },
  )
  return respostaDePagadores(pedido, conta, resultado)
}

// ---------- Grupos ----------
const gruposListar = async (pedido: PedidoCobranca): Promise<RespostaCobranca> => {
  const grupos = await pedido.cobranca.grupos(parametro(pedido, 'conta'))
  return {
    status: 200,
    corpo: grupos.map((item) => item.nome).toSorted((a, b) => a.localeCompare(b, 'pt-BR')),
  }
}

const gruposCriar = async (pedido: PedidoCobranca) => {
  const conta = parametro(pedido, 'conta')
  const { nome } = pedido.entrada as { nome: string }
  return resposta(
    await escrever(pedido, pedido.contexto, { conta, nome }, 201, {
      arquivo: (estado, instante, quem) => arquivo.criarGrupo(estado, instante, quem, conta, nome),
      postgres: (cliente, instante, quem) =>
        postgres.criarGrupo(cliente, instante, quem, conta, nome),
    }),
  )
}

const gruposAdicionar = async (pedido: PedidoCobranca) => {
  const conta = parametro(pedido, 'conta')
  const grupo = parametro(pedido, 'grupo')
  const { ids } = pedido.entrada as { ids: string[] }
  const resultado = await escrever(pedido, pedido.contexto, { conta, grupo, ids }, 200, {
    arquivo: (estado, instante, quem) =>
      arquivo.adicionarAoGrupo(estado, instante, quem, conta, grupo, ids),
    postgres: (cliente, instante, quem) =>
      postgres.adicionarAoGrupo(cliente, instante, quem, conta, grupo, ids),
  })
  return respostaDePagadores(pedido, conta, resultado)
}

export const rotas: TabelaDeRotas = {
  'admin.cobranca.cedentes.criar': cedentesCriar,
  'admin.cobranca.cedentes.situacao': cedentesSituacao,
  'cobranca.pagadores.listar': pagadoresListar,
  'cobranca.pagadores.criar': pagadoresCriar,
  'cobranca.pagadores.atualizar': pagadoresAtualizar,
  'cobranca.grupos.listar': gruposListar,
  'cobranca.grupos.criar': gruposCriar,
  'cobranca.grupos.adicionar': gruposAdicionar,
}
