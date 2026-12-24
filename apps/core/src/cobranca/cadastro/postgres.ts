import type { CedenteCore, NovoCedenteCore, SalvarPagadorCore } from '@ib/contratos/core-fundacao'
import type { Efeito } from '../../efeitos.ts'
import { ErroCore } from '../../erro.ts'
import type { Cliente } from '../../postgres-escrita.ts'
import type { CedenteDaCobranca, PagadorDaCobranca } from '../repositorio.ts'
import type { Quem } from './arquivo.ts'
import {
  dadosDoPedido,
  efeitoAtribuicao,
  efeitoCedenteCriado,
  efeitoGrupoCriado,
  efeitoPagadorSalvo,
  efeitoSituacaoDoCedente,
  exigirGrupo,
  exigirPagador,
  guardar,
  novaVersao,
  novoIdDeCedente,
  novoIdDePagador,
  semRepetidos,
  versaoComGrupo,
  type PagadorGuardado,
  type VersaoNova,
} from './regras.ts'

// Camada de Postgres do cadastro: roda dentro da transação que o repositório abre para a escrita (que
// grava idempotência e trilha na mesma transação). O banco só guarda (P1): a regra está em `regras.ts`.
// `core_app` não tem UPDATE em `pagador`, então a versão nova se serializa por trava de aviso
// (`pg_advisory_xact_lock`) sobre o pagador, e não por `SELECT ... FOR UPDATE`.

const inteiro = (valor: string | number) => {
  const numero = Number(valor)
  if (!Number.isSafeInteger(numero)) throw new Error('Valor fora do intervalo de inteiros seguros.')
  return numero
}

async function contaExiste(c: Cliente, { parceiro }: Quem, conta: string) {
  const achou = await c.query(
    `SELECT 1 FROM core.conta WHERE id = $1 AND parceiro_id = $2 AND natureza = 'cliente'`,
    [conta, parceiro],
  )
  return achou.rowCount === 1
}

async function grupoExiste(c: Cliente, { parceiro }: Quem, conta: string, nome: string) {
  const achou = await c.query(
    'SELECT 1 FROM core.grupo_pagadores WHERE parceiro_id = $1 AND conta_id = $2 AND nome = $3',
    [parceiro, conta, nome],
  )
  return achou.rowCount === 1
}

interface LinhaCedente {
  id: string
  conta_id: string
  nome: string
  documento: string
  codigo_cedente: string
  ultimo_nosso_numero: string
  situacao: 'ativo' | 'inativo'
  criado_por: string
  criado_em: Date
}
const paraCedente = (linha: LinhaCedente): CedenteDaCobranca => ({
  id: linha.id,
  conta: linha.conta_id,
  nome: linha.nome,
  documento: linha.documento,
  codigoCedente: linha.codigo_cedente,
  ultimoNossoNumero: inteiro(linha.ultimo_nosso_numero),
  situacao: linha.situacao,
  criadoPor: linha.criado_por,
  criadoEm: linha.criado_em.toISOString(),
})

interface LinhaPagador {
  id: string
  conta_id: string
  versao: number
  nome: string
  documento: string
  email: string
  telefone: string | null
  cep: string
  endereco: string
  grupo: string | null
  criado_em: Date
}
const paraPagador = (linha: LinhaPagador): PagadorDaCobranca => ({
  id: linha.id,
  conta: linha.conta_id,
  versao: linha.versao,
  nome: linha.nome,
  documento: linha.documento,
  email: linha.email,
  telefone: linha.telefone,
  cep: linha.cep,
  endereco: linha.endereco,
  grupo: linha.grupo,
  criadoEm: linha.criado_em.toISOString(),
})

/** Trava o pagador contra outra versão ao mesmo tempo e devolve a versão vigente (ou `null`). */
async function vigente(
  c: Cliente,
  { parceiro }: Quem,
  conta: string,
  id: string,
): Promise<PagadorDaCobranca | null> {
  await c.query('SELECT pg_advisory_xact_lock(hashtextextended($1, 0))', ['cobranca.pagador:' + id])
  const achou = await c.query<LinhaPagador>(
    `SELECT p.id, p.conta_id, v.versao, v.nome, v.documento, v.email, v.telefone, v.cep, v.endereco,
            v.grupo, p.criado_em
       FROM core.pagador p
       JOIN LATERAL (SELECT * FROM core.pagador_versao WHERE pagador_id = p.id
                     ORDER BY versao DESC LIMIT 1) v ON true
      WHERE p.id = $1 AND p.parceiro_id = $2 AND p.conta_id = $3`,
    [id, parceiro, conta],
  )
  return achou.rows[0] ? paraPagador(achou.rows[0]) : null
}

async function gravarVersao(c: Cliente, { parceiro }: Quem, versao: VersaoNova) {
  await c.query(
    `INSERT INTO core.pagador_versao (pagador_id, versao, parceiro_id, conta_id, nome, documento,
       email, telefone, cep, endereco, grupo, ator_id, criado_em)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13::timestamptz)`,
    [
      versao.pagador,
      versao.versao,
      parceiro,
      versao.conta,
      versao.nome,
      versao.documento,
      versao.email,
      versao.telefone,
      versao.cep,
      versao.endereco,
      versao.grupo,
      versao.ator,
      versao.criadoEm,
    ],
  )
}

export async function criarCedente(
  c: Cliente,
  instante: Date,
  quem: Quem,
  conta: string,
  entrada: NovoCedenteCore,
): Promise<Efeito<CedenteCore>> {
  if (!(await contaExiste(c, quem, conta))) throw new ErroCore('conta_inexistente')
  const cedente: CedenteDaCobranca = {
    id: novoIdDeCedente(),
    conta,
    nome: entrada.nome,
    documento: entrada.documento,
    codigoCedente: entrada.codigoCedente,
    ultimoNossoNumero: 0,
    situacao: 'ativo',
    criadoPor: quem.ator,
    criadoEm: instante.toISOString(),
  }
  // O código é único no parceiro (índice único): quem chegar depois espera e vê o conflito.
  const gravou = await c.query(
    `INSERT INTO core.cedente (id, parceiro_id, conta_id, nome, documento, codigo_cedente,
       ultimo_nosso_numero, situacao, criado_por, criado_em)
     VALUES ($1, $2, $3, $4, $5, $6, 0, 'ativo', $7, $8::timestamptz)
     ON CONFLICT (parceiro_id, codigo_cedente) DO NOTHING`,
    [
      cedente.id,
      quem.parceiro,
      conta,
      cedente.nome,
      cedente.documento,
      cedente.codigoCedente,
      quem.ator,
      cedente.criadoEm,
    ],
  )
  if (gravou.rowCount !== 1) throw new ErroCore('codigo_cedente_em_uso')
  return efeitoCedenteCriado(cedente, entrada.motivo)
}

export async function situacaoDoCedente(
  c: Cliente,
  quem: Quem,
  conta: string,
  id: string,
  situacao: CedenteDaCobranca['situacao'],
): Promise<Efeito<CedenteCore>> {
  if (!(await contaExiste(c, quem, conta))) throw new ErroCore('conta_inexistente')
  // Trava o cedente como a emissão faz, para a situação não mudar no meio de um nosso número.
  const achou = await c.query<LinhaCedente>(
    `SELECT id, conta_id, nome, documento, codigo_cedente, ultimo_nosso_numero::text, situacao,
            criado_por, criado_em
       FROM core.cedente
      WHERE id = $1 AND parceiro_id = $2 AND conta_id = $3
        FOR UPDATE`,
    [id, quem.parceiro, conta],
  )
  if (!achou.rows[0]) throw new ErroCore('cedente_inexistente')
  const cedente = paraCedente(achou.rows[0])
  const efeito = efeitoSituacaoDoCedente(cedente, situacao)
  if (cedente.situacao !== situacao)
    await c.query('UPDATE core.cedente SET situacao = $1 WHERE id = $2 AND parceiro_id = $3', [
      situacao,
      id,
      quem.parceiro,
    ])
  return efeito
}

export async function criarGrupo(
  c: Cliente,
  instante: Date,
  quem: Quem,
  conta: string,
  nome: string,
): Promise<Efeito<string>> {
  const gravou = await c.query(
    `INSERT INTO core.grupo_pagadores (conta_id, nome, parceiro_id, criado_por, criado_em)
     VALUES ($1, $2, $3, $4, $5::timestamptz)
     ON CONFLICT (conta_id, nome) DO NOTHING`,
    [conta, nome, quem.parceiro, quem.ator, instante.toISOString()],
  )
  if (gravou.rowCount !== 1) throw new ErroCore('grupo_existente')
  return efeitoGrupoCriado(conta, nome)
}

export async function criarPagador(
  c: Cliente,
  instante: Date,
  quem: Quem,
  conta: string,
  entrada: SalvarPagadorCore,
): Promise<Efeito<PagadorGuardado>> {
  if (entrada.grupo !== undefined) exigirGrupo(await grupoExiste(c, quem, conta, entrada.grupo))
  const id = novoIdDePagador()
  const versao = novaVersao(
    {
      pagador: id,
      conta,
      dados: dadosDoPedido(entrada.dados),
      grupoPedido: entrada.grupo,
      ator: quem.ator,
      instante,
    },
    null,
  )
  await c.query(
    `INSERT INTO core.pagador (id, parceiro_id, conta_id, criado_em) VALUES ($1, $2, $3, $4::timestamptz)`,
    [id, quem.parceiro, conta, instante.toISOString()],
  )
  await gravarVersao(c, quem, versao)
  return efeitoPagadorSalvo(versao, null)
}

export async function atualizarPagador(
  c: Cliente,
  instante: Date,
  quem: Quem,
  conta: string,
  id: string,
  entrada: SalvarPagadorCore,
): Promise<Efeito<PagadorGuardado>> {
  const atual = exigirPagador(await vigente(c, quem, conta, id))
  if (entrada.grupo !== undefined) exigirGrupo(await grupoExiste(c, quem, conta, entrada.grupo))
  const versao = novaVersao(
    {
      pagador: id,
      conta,
      dados: dadosDoPedido(entrada.dados),
      grupoPedido: entrada.grupo,
      ator: quem.ator,
      instante,
    },
    atual,
  )
  await gravarVersao(c, quem, versao)
  return efeitoPagadorSalvo(versao, atual)
}

export async function adicionarAoGrupo(
  c: Cliente,
  instante: Date,
  quem: Quem,
  conta: string,
  grupo: string,
  ids: readonly string[],
): Promise<Efeito<PagadorGuardado[]>> {
  exigirGrupo(await grupoExiste(c, quem, conta, grupo))
  // Em ordem de id, para dois pedidos com os mesmos pagadores não se travarem um ao outro.
  const pedidos = semRepetidos(ids).toSorted()
  const vigentes: PagadorDaCobranca[] = []
  for (const id of pedidos) vigentes.push(exigirPagador(await vigente(c, quem, conta, id)))
  // A lista volta na ordem do cadastro, a mesma da listagem.
  const ordem = await c.query<{ id: string }>(
    'SELECT id FROM core.pagador WHERE parceiro_id = $1 AND conta_id = $2 AND id = ANY($3::text[]) ORDER BY ordem',
    [quem.parceiro, conta, pedidos],
  )
  const porId = new Map(vigentes.map((item) => [item.id, item]))
  const alterados: string[] = []
  const selecionados: PagadorGuardado[] = []
  for (const { id } of ordem.rows) {
    const atual = porId.get(id)!
    if (atual.grupo === grupo) {
      selecionados.push(guardar({ pagador: atual.id, ...atual }))
      continue
    }
    const versao = versaoComGrupo(atual, grupo, quem.ator, instante)
    await gravarVersao(c, quem, versao)
    alterados.push(id)
    selecionados.push(guardar(versao))
  }
  return efeitoAtribuicao(conta, grupo, selecionados, alterados)
}

/** Versões já gravadas, para devolver o pagador por inteiro no lugar da referência guardada (CB-62). */
export async function lerVersoes(
  c: Cliente,
  { parceiro }: Quem,
  conta: string,
  refs: readonly PagadorGuardado[],
) {
  if (refs.length === 0) return []
  const achou = await c.query<{
    id: string
    versao: number
    nome: string
    documento: string
    email: string
    telefone: string | null
    cep: string
    endereco: string
    grupo: string | null
  }>(
    `SELECT v.pagador_id AS id, v.versao, v.nome, v.documento, v.email, v.telefone, v.cep, v.endereco,
            v.grupo
       FROM core.pagador_versao v
       JOIN unnest($3::text[], $4::int[]) AS ref (id, versao)
         ON ref.id = v.pagador_id AND ref.versao = v.versao
      WHERE v.parceiro_id = $1 AND v.conta_id = $2`,
    [parceiro, conta, refs.map((ref) => ref.id), refs.map((ref) => ref.versao)],
  )
  return refs.map((ref) => {
    const linha = achou.rows.find((item) => item.id === ref.id && item.versao === ref.versao)
    if (!linha) throw new Error('Versão do pagador guardada não foi encontrada.')
    return linha
  })
}
