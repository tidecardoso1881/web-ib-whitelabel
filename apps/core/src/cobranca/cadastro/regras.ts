import { randomUUID } from 'node:crypto'
import type { Pagador } from '@ib/contratos/cobranca'
import type { CedenteCore, SalvarPagadorCore } from '@ib/contratos/core-fundacao'
import type { Efeito } from '../../efeitos.ts'
import { ErroCore } from '../../erro.ts'
import type { CedenteDaCobranca, PagadorDaCobranca } from '../repositorio.ts'

// Regras puras do cadastro da cobrança (COB-C1 e COB-C2; SDD-07 CB-09, CB-61, CB-62 e 8.1). Nada aqui
// lê ou grava: as duas camadas de armazenamento (`arquivo.ts` e `postgres.ts`) leem o que a regra pede,
// chamam estas funções e gravam o resultado. Assim a regra é uma só para o arquivo e para o Postgres.
//
// CPF e CNPJ do pagador (CB-62): ficam só em `pagador_versao`. Nunca vão para a trilha, para a
// idempotência (que guarda só `{ id, versao, documento mascarado }`) nem para o log.

/** Rótulo do pagador sem grupo: o contrato do IB exige texto em `grupo`, e o banco guarda nulo. */
export const SEM_GRUPO = 'Sem grupo'
/** Teto da lista de pagadores (SDD-07 4.4). */
export const LIMITE_PAGADORES = 100

export const apenasDigitos = (texto: string) => texto.replace(/\D/g, '')

/** CPF `***.456.789-**` (CB-62) e CNPJ `**.***.333/0001-**`: só o miolo, nunca o número inteiro. */
export function mascararDocumento(documento: string) {
  const d = apenasDigitos(documento)
  if (d.length === 14) return `**.***.${d.slice(5, 8)}/${d.slice(8, 12)}-**`
  return `***.${d.slice(3, 6)}.${d.slice(6, 9)}-**`
}

/** `m***@exemplo.test`: a primeira letra e o domínio. */
export function mascararEmail(email: string) {
  const [local = '', dominio = ''] = email.split('@')
  return `${local.slice(0, 1)}***@${dominio}`
}

/** Dados de uma versão de pagador como o banco guarda: documento e CEP só com dígitos. */
export interface DadosDoPagador {
  nome: string
  documento: string
  email: string
  telefone: string | null
  cep: string
  endereco: string
}

export function dadosDoPedido(dados: SalvarPagadorCore['dados']): DadosDoPagador {
  return {
    nome: dados.nome,
    documento: apenasDigitos(dados.documento),
    email: dados.email,
    telefone: dados.telefone,
    cep: apenasDigitos(dados.cep),
    endereco: dados.endereco,
  }
}

/** Linha de `pagador_versao`. */
export interface VersaoNova extends DadosDoPagador {
  pagador: string
  versao: number
  conta: string
  /** `null` = "Sem grupo". */
  grupo: string | null
  ator: string
  criadoEm: string
}

export const novoIdDePagador = () => 'pagador-' + randomUUID()
export const novoIdDeCedente = () => 'cedente-' + randomUUID()

/**
 * Versão 1 (criar) ou a seguinte (atualizar). `grupoPedido` ausente mantém o grupo da versão vigente;
 * com a versão vigente ausente (criar), fica sem grupo.
 */
export function novaVersao(
  entrada: {
    pagador: string
    conta: string
    dados: DadosDoPagador
    grupoPedido: string | undefined
    ator: string
    instante: Date
  },
  vigente: PagadorDaCobranca | null,
): VersaoNova {
  return {
    ...entrada.dados,
    pagador: entrada.pagador,
    versao: (vigente?.versao ?? 0) + 1,
    conta: entrada.conta,
    grupo: entrada.grupoPedido ?? vigente?.grupo ?? null,
    ator: entrada.ator,
    criadoEm: entrada.instante.toISOString(),
  }
}

/** A mesma versão com outro grupo (atribuição em massa): os dados não mudam. */
export function versaoComGrupo(
  vigente: PagadorDaCobranca,
  grupo: string,
  ator: string,
  instante: Date,
): VersaoNova {
  return {
    nome: vigente.nome,
    documento: vigente.documento,
    email: vigente.email,
    telefone: vigente.telefone,
    cep: vigente.cep,
    endereco: vigente.endereco,
    pagador: vigente.id,
    versao: vigente.versao + 1,
    conta: vigente.conta,
    grupo,
    ator,
    criadoEm: instante.toISOString(),
  }
}

/** Resposta do contrato (`pagadorSchema`): o dado do pagador como está na versão, sem a versão. */
export function paraResposta(item: {
  id: string
  nome: string
  documento: string
  email: string
  telefone: string | null
  cep: string
  endereco: string
  grupo: string | null
}): Pagador {
  return {
    id: item.id,
    nome: item.nome,
    documento: item.documento,
    email: item.email,
    cep: item.cep,
    endereco: item.endereco,
    grupo: item.grupo ?? SEM_GRUPO,
    ...(item.telefone !== null && { telefone: item.telefone }),
  }
}

/** Referência a uma versão de pagador: o que a idempotência guarda no lugar do pagador (CB-62). */
export interface PagadorGuardado {
  id: string
  versao: number
  /** Mascarado (CB-62). */
  documento: string
}

export const guardar = (versao: {
  pagador: string
  versao: number
  documento: string
}): PagadorGuardado => ({
  id: versao.pagador,
  versao: versao.versao,
  documento: mascararDocumento(versao.documento),
})

/** Só o que a trilha pode ter: os campos que mudaram, com documento e e-mail mascarados (SDD-07 8.1). */
export function mudancasParaTrilha(anterior: PagadorDaCobranca | null, nova: VersaoNova) {
  const campos = (
    ['nome', 'documento', 'email', 'telefone', 'cep', 'endereco', 'grupo'] as const
  ).filter((campo) => (anterior ? anterior[campo] !== nova[campo] : true))
  return {
    campos,
    ...(campos.includes('documento') && { documento: mascararDocumento(nova.documento) }),
    ...(campos.includes('email') && { email: mascararEmail(nova.email) }),
    ...(campos.includes('grupo') && { grupo: nova.grupo ?? SEM_GRUPO }),
  }
}

/** Sem acento, sem maiúscula: a busca por nome não depende de como o Master digitou. */
const simplificar = (texto: string) =>
  texto
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()

/**
 * `GET /pagadores?busca&grupo` (SDD-07 4.4): por nome ou documento, até 100. O filtro de grupo vale o
 * rótulo que o contrato mostra, por isso `Sem grupo` casa também com o pagador sem grupo.
 */
export function filtrarPagadores(
  pagadores: readonly PagadorDaCobranca[],
  filtros: { busca?: string; grupo?: string } | undefined,
) {
  const busca = filtros?.busca ? simplificar(filtros.busca) : undefined
  const digitos = filtros?.busca ? apenasDigitos(filtros.busca) : ''
  return pagadores
    .filter((item) => {
      if (filtros?.grupo !== undefined && (item.grupo ?? SEM_GRUPO) !== filtros.grupo) return false
      if (busca === undefined) return true
      return (
        simplificar(item.nome).includes(busca) ||
        (digitos !== '' && item.documento.includes(digitos))
      )
    })
    .slice(0, LIMITE_PAGADORES)
}

/** Ids repetidos no pedido contam uma vez, na ordem em que vieram. */
export const semRepetidos = (ids: readonly string[]) => [...new Set(ids)]

export function exigirPagador<T>(achado: T | null | undefined): T {
  if (!achado) throw new ErroCore('pagador_inexistente')
  return achado
}
export function exigirGrupo(existe: boolean) {
  if (!existe) throw new ErroCore('grupo_inexistente')
}

// ---------------------------------------------------------------------------------------------
// Efeitos: o corpo guardado na idempotência e a linha da trilha de cada escrita (SDD-07 8.1).

/** Cedente como a retaguarda recebe (`cedenteCoreSchema`); o documento do cedente não sai. */
export function paraCedenteCore(cedente: CedenteDaCobranca): CedenteCore {
  return {
    id: cedente.id,
    nome: cedente.nome,
    conta: cedente.conta,
    codigoCedente: cedente.codigoCedente,
    situacao: cedente.situacao,
  }
}

/** `cobranca.cedente.criar`: nome, código e situação, com o motivo que a retaguarda informou. */
export function efeitoCedenteCriado(
  cedente: CedenteDaCobranca,
  motivo: string,
): Efeito<CedenteCore> {
  return {
    corpo: paraCedenteCore(cedente),
    acao: 'cobranca.cedente.criar',
    antes: null,
    depois: {
      alvo: 'cedente:' + cedente.id,
      conta: cedente.conta,
      nome: cedente.nome,
      codigoCedente: cedente.codigoCedente,
      situacao: cedente.situacao,
      motivo,
    },
  }
}

/** `cobranca.cedente.situacao`. Situação igual à de hoje não muda nada e não deixa trilha. */
export function efeitoSituacaoDoCedente(
  cedente: CedenteDaCobranca,
  situacao: CedenteDaCobranca['situacao'],
): Efeito<CedenteCore> {
  const novo = { ...cedente, situacao }
  if (cedente.situacao === situacao) return { corpo: paraCedenteCore(novo) }
  return {
    corpo: paraCedenteCore(novo),
    acao: 'cobranca.cedente.situacao',
    antes: { situacao: cedente.situacao },
    depois: {
      alvo: 'cedente:' + cedente.id,
      conta: cedente.conta,
      nome: cedente.nome,
      codigoCedente: cedente.codigoCedente,
      situacao,
    },
  }
}

export const efeitoGrupoCriado = (conta: string, nome: string): Efeito<string> => ({
  corpo: nome,
  acao: 'cobranca.grupo.criar',
  depois: { alvo: 'grupo:' + nome, conta, nome },
})

/** `cobranca.pagador.salvar`: o corpo guardado é só a referência (CB-62). */
export function efeitoPagadorSalvo(
  versao: VersaoNova,
  anterior: PagadorDaCobranca | null,
): Efeito<PagadorGuardado> {
  return {
    corpo: guardar(versao),
    acao: 'cobranca.pagador.salvar',
    antes: anterior ? { versao: anterior.versao } : null,
    depois: {
      alvo: 'pagador:' + versao.pagador,
      conta: versao.conta,
      versao: versao.versao,
      ...mudancasParaTrilha(anterior, versao),
    },
  }
}

/** `cobranca.grupo.atribuir`: só deixa trilha se algum pagador mudou de grupo. */
export function efeitoAtribuicao(
  conta: string,
  grupo: string,
  selecionados: readonly PagadorGuardado[],
  alterados: readonly string[],
): Efeito<PagadorGuardado[]> {
  return {
    corpo: [...selecionados],
    ...(alterados.length > 0 && {
      acao: 'cobranca.grupo.atribuir',
      depois: { alvo: 'grupo:' + grupo, conta, nome: grupo, ids: [...alterados] },
    }),
  }
}
