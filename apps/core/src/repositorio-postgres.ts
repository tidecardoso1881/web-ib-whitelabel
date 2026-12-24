import type pg from 'pg'
import { boletoCoreSchema, type BoletoCore } from '@ib/contratos/core-boletos'
import {
  ajusteCoreSchema,
  contaCoreSchema,
  lancamentoCoreSchema,
  lancamentoExtratoCoreSchema,
  paginaExtratoCoreSchema,
  transferenciaCoreSchema,
  type FiltrosExtratoCore,
} from '@ib/contratos/core-contas'
import {
  configuracaoParceiroVersaoSchema,
  estornoCoreSchema,
  novaConfiguracaoParceiroSchema,
} from '@ib/contratos/core-fundacao'
import { estadoCobrancaVazio } from './cobranca/estado.ts'
import { cobrancaEmPostgres } from './cobranca/postgres.ts'
import { gravarCobranca } from './cobranca/postgres-semente.ts'
import {
  efeitoAjustar,
  efeitoCompensar,
  efeitoConfiguracao,
  efeitoEstornar,
  efeitoTransferir,
  type Efeito,
} from './efeitos.ts'
import {
  efeitoAbrirConta,
  efeitoAprovarAbertura,
  efeitoCadastrarEmpresa,
  efeitoHabilitarParceiro,
  efeitoLiberarConta,
  efeitoVerificarEmpresa,
  efeitoVincularMaster,
  obterEmpresa,
  obterPedido,
} from './efeitos-empresa.ts'
import {
  aprovacaoAberturaSchema,
  empresaSchema,
  habilitacaoSchema,
  liberacaoContaSchema,
  novaEmpresaSchema,
  novoMasterSchema,
  pedidoAberturaSchema,
  verificacaoEmpresaSchema,
  vinculoMasterSchema,
  type AberturaAceita,
  type Empresa,
  type Habilitacao,
  type PedidoAbertura,
  type PedidoConta,
  type VinculoMaster,
} from './empresa.ts'
import { ErroCore } from './erro.ts'
import {
  conferirDataDoSaldo,
  contaNaoApareceAoLeitor,
  lancamentoNaoApareceAoLeitor,
  montarSaldo,
  padraoDeBusca,
  periodoDoExtrato,
  semAcento,
  podeLer,
  TAMANHO_PADRAO_DO_EXTRATO,
  type Leitor,
} from './leitura-conta.ts'
import {
  idInterna,
  type ContaArquivo,
  type Estado,
  type LinhaTrilha,
  type OperacaoArquivo,
} from './estado.ts'
import { resumoDoPedido } from './idempotencia.ts'
import {
  atualizarEmpresa,
  atualizarPedido,
  gravarEstado,
  inserirConfiguracao,
  inserirConta,
  inserirEmpresa,
  inserirHabilitacao,
  inserirLancamento,
  inserirOperacao,
  inserirPedido,
  inserirTrilha,
  inserirVinculoMaster,
  juntarAtor,
  type Cliente,
} from './postgres-escrita.ts'
import type {
  Contexto,
  RepositorioCore,
  RepositorioParceiro,
  Resultado,
  SituacaoParceiro,
} from './repositorio.ts'
import { estadoDaSemente, hoje } from './semente.ts'
import type { EntradaTrilha, GanchosTrilha } from './trilha.ts'

// Repositório do core em PostgreSQL (SDD-00, 3, 6.1 e 6.2). Mesmas regras do repositório em arquivo:
// as escritas rodam as funções de `efeitos.ts` sobre o recorte do estado lido com as contas travadas
// (`SELECT ... FOR UPDATE`, em ordem de id), e só então gravam as linhas novas, a idempotência e a trilha
// na mesma transação (R-16). O banco só guarda (P1).

export interface OpcoesPostgres {
  /** Relógio. Os testes fixam o instante. */
  agora?: () => Date
  ganchos?: GanchosTrilha
  /**
   * Conexão com o papel dono das tabelas (`core_migracao`). Só a restauração da semente (`demo`) a usa:
   * `core_app` não pode apagar nada (P4). Sem ela, `restaurar` responde `404 nao_encontrado`.
   */
  administracao?: pg.Pool
}

const TABELAS = [
  // Cobrança: aponta para conta e parceiro. `core.feriado` fica de fora (dado de plataforma).
  'core.registro_envio',
  'core.boleto_evento',
  'core.boleto_registro',
  'core.nosso_numero',
  'core.boleto',
  'core.serie_boletos',
  'core.pagador_versao',
  'core.pagador',
  'core.grupo_pagadores',
  'core.cedente',
  'core.vinculo_master',
  'core.pedido_abertura',
  'core.empresa',
  'core.parceiro_habilitacao',
  'core.boleto_simulado',
  'core.idempotencia',
  'core.lancamento',
  'core.operacao',
  'core.conta',
  'core.parceiro_configuracao',
  'core.trilha_selo',
  'core.trilha',
  'core.parceiro',
].join(', ')

/** Quantas vezes repete a transação inteira em impasse ou falha de serialização (6.1). */
const REPETICOES = 3
const CHAVE_EM_USO = Symbol('chave_em_uso')

/** Bigint do banco chega como texto; acima do inteiro seguro é defeito, nunca número arredondado (T-07). */
function inteiro(valor: string | number): number {
  const numero = Number(valor)
  if (!Number.isSafeInteger(numero)) throw new Error('Valor fora do intervalo de inteiros seguros.')
  return numero
}

const esperar = (ms: number) => new Promise((resolver) => setTimeout(resolver, ms))

function codigoDe(erro: unknown): string | undefined {
  return typeof erro === 'object' && erro && 'code' in erro ? String(erro.code) : undefined
}
function restricaoDe(erro: unknown): string | undefined {
  return typeof erro === 'object' && erro && 'constraint' in erro
    ? String(erro.constraint)
    : undefined
}

/** Erros do banco que têm resposta no catálogo do core; o resto segue como defeito (500). */
function traduzir(erro: unknown): unknown {
  const codigo = codigoDe(erro)
  if (codigo === '55P03' || codigo === '57014') return new ErroCore('tente_novamente')
  if (codigo === '23505') {
    if (restricaoDe(erro) === 'parceiro_configuracao_pkey') return new ErroCore('conflito_versao')
    if (restricaoDe(erro) === 'operacao_estorno_de') return new ErroCore('ja_estornada')
  }
  return erro
}
const repetivel = (erro: unknown) => ['40P01', '40001'].includes(codigoDe(erro) ?? '')
const idempotenciaRepetida = (erro: unknown) =>
  codigoDe(erro) === '23505' && restricaoDe(erro) === 'idempotencia_pkey'

interface LinhaConta {
  id: string
  parceiro_id: string
  natureza: string
  agencia: string
  numero: string
  titular: string
  situacao: string
  saldo_centavos: string
  versao: string
}
const COLUNAS_CONTA =
  'id, parceiro_id, natureza, agencia, numero, titular, situacao, saldo_centavos::text, versao::text'
const paraConta = (linha: LinhaConta): ContaArquivo => ({
  id: linha.id,
  agencia: linha.agencia,
  numero: linha.numero,
  titular: linha.titular,
  saldo: inteiro(linha.saldo_centavos),
  parceiro: linha.parceiro_id,
  situacao: linha.situacao,
  versao: inteiro(linha.versao),
})

interface LinhaLancamento {
  id: string
  conta_id: string
  operacao_id: string
  valor_centavos: string
  saldo_apos_centavos: string
  canal: string
  tipo: string
  contraparte: string
  descricao: string
  origem_modulo: string | null
  origem_id: string | null
  data: string
}
const COLUNAS_LANCAMENTO = `id, conta_id, operacao_id, valor_centavos::text, saldo_apos_centavos::text,
  canal, tipo, contraparte, descricao, origem_modulo, origem_id, to_char(data_contabil, 'YYYY-MM-DD') AS data`
const paraLancamento = (linha: LinhaLancamento) =>
  lancamentoCoreSchema.parse({
    id: linha.id,
    conta: linha.conta_id,
    data: linha.data,
    canal: linha.canal,
    tipo: linha.tipo,
    contraparte: linha.contraparte,
    descricao: linha.descricao,
    valor: inteiro(linha.valor_centavos),
    status: 'efetivado',
    ...(linha.origem_modulo && { origem: { modulo: linha.origem_modulo, id: linha.origem_id } }),
    operacao: linha.operacao_id,
    saldoApos: inteiro(linha.saldo_apos_centavos),
    dataContabil: linha.data,
  })

/**
 * `WHERE` do extrato: conta, parceiro, corte `ateVersao`, período e os filtros, todos com "e". Serve
 * à contagem, às somas e à página, para os três falarem do mesmo conjunto (CC-H08).
 */
function condicoesDoExtrato(
  conta: string,
  parceiro: string,
  corte: number,
  periodo: { de: string; ate: string },
  filtros: FiltrosExtratoCore,
) {
  const valores: unknown[] = [conta, parceiro, corte, periodo.de, periodo.ate]
  const condicoes = [
    'conta_id = $1',
    'parceiro_id = $2',
    'versao_conta <= $3',
    'data_contabil >= $4::date',
    'data_contabil <= $5::date',
  ]
  const parametro = (valor: unknown) => '$' + valores.push(valor)
  if (filtros.canais) condicoes.push(`canal = ANY(${parametro(filtros.canais)}::text[])`)
  if (filtros.tipo !== undefined)
    condicoes.push(`${SEM_ACENTO('tipo')} = ${parametro(semAcento(filtros.tipo))}`)
  if (filtros.movimento === 'entradas') condicoes.push('valor_centavos > 0')
  if (filtros.movimento === 'saidas') condicoes.push('valor_centavos < 0')
  if (filtros.minCentavos !== undefined)
    condicoes.push(`abs(valor_centavos) >= ${parametro(filtros.minCentavos)}::bigint`)
  if (filtros.maxCentavos !== undefined)
    condicoes.push(`abs(valor_centavos) <= ${parametro(filtros.maxCentavos)}::bigint`)
  if (filtros.q !== undefined) {
    const padrao = parametro(padraoDeBusca(filtros.q))
    condicoes.push(
      `(${SEM_ACENTO('tipo')} LIKE ${padrao} OR ${SEM_ACENTO('contraparte')} LIKE ${padrao})`,
    )
  }
  return { where: condicoes.join(' AND '), valores }
}

/** Coluna em minúsculas e sem acento, igual a `semAcento` do arquivo (a extensão `unaccent` seria migração). */
const SEM_ACENTO = (coluna: string) =>
  `translate(lower(${coluna}), 'áàâãäéèêëíìîïóòôõöúùûüçñ', 'aaaaaeeeeiiiiooooouuuucn')`

interface LinhaBoleto {
  id: string
  conta_id: string
  nosso_numero: string
  pagador: string
  valor_centavos: string
  vencimento: string
  status: string
}
const COLUNAS_BOLETO = `id, conta_id, nosso_numero, pagador, valor_centavos::text,
  to_char(vencimento, 'YYYY-MM-DD') AS vencimento, status`
const paraBoleto = (linha: LinhaBoleto): BoletoCore =>
  boletoCoreSchema.parse({
    id: linha.id,
    conta: linha.conta_id,
    nossoNumero: linha.nosso_numero,
    pagador: linha.pagador,
    valorCentavos: inteiro(linha.valor_centavos),
    vencimento: linha.vencimento,
    status: linha.status,
  })

interface LinhaOperacao {
  id: string
  parceiro_id: string
  tipo: string
  modulo: string
  estorno_de: string | null
  pedido: unknown
  ator_tipo: string
  ator_id: string
  canal: string | null
  requisicao_id: string
  data_contabil: string
  efetivada_em: Date
}
const COLUNAS_OPERACAO = `id, parceiro_id, tipo, modulo, estorno_de, pedido, ator_tipo, ator_id, canal,
  requisicao_id, to_char(data_contabil, 'YYYY-MM-DD') AS data_contabil, efetivada_em`
const paraOperacao = (linha: LinhaOperacao): OperacaoArquivo => ({
  id: linha.id,
  tipo: linha.tipo as OperacaoArquivo['tipo'],
  estornoDe: linha.estorno_de,
  dataContabil: linha.data_contabil,
  efetivadaEm: linha.efetivada_em.toISOString(),
  parceiro: linha.parceiro_id,
  modulo: linha.modulo,
  ator: juntarAtor(linha.ator_tipo, linha.ator_id),
  canal: linha.canal as OperacaoArquivo['canal'],
  requisicao: linha.requisicao_id,
  pedido: linha.pedido,
})

interface LinhaEmpresa {
  id: string
  parceiro_id: string
  cnpj: string
  razao_social: string
  responsavel: string | null
  endereco: string | null
  validacao: string
  validado_por: string | null
  validado_em: Date | null
  validacao_motivo: string | null
  abertura_aceita_por: string | null
  abertura_aceita_em: Date | null
  criado_por: string
  criado_em: Date
}
const COLUNAS_EMPRESA = `id, parceiro_id, cnpj, razao_social, responsavel, endereco, validacao, validado_por,
  validado_em, validacao_motivo, abertura_aceita_por, abertura_aceita_em, criado_por, criado_em`
const paraEmpresa = (linha: LinhaEmpresa): Empresa =>
  empresaSchema.parse({
    id: linha.id,
    parceiro: linha.parceiro_id,
    cnpj: linha.cnpj,
    razaoSocial: linha.razao_social,
    responsavel: linha.responsavel,
    endereco: linha.endereco,
    validacao: linha.validacao,
    validadoPor: linha.validado_por,
    validadoEm: linha.validado_em?.toISOString() ?? null,
    validacaoMotivo: linha.validacao_motivo,
    aberturaAceitaPor: linha.abertura_aceita_por,
    aberturaAceitaEm: linha.abertura_aceita_em?.toISOString() ?? null,
    criadoPor: linha.criado_por,
    criadoEm: linha.criado_em.toISOString(),
  })

interface LinhaPedido {
  id: string
  parceiro_id: string
  empresa_id: string
  situacao: string
  solicitado_por: string
  solicitado_em: Date
  aprovado_por: string | null
  aprovado_em: Date | null
  conta_id: string | null
  liberado_por: string | null
  liberado_em: Date | null
}
const COLUNAS_PEDIDO = `id, parceiro_id, empresa_id, situacao, solicitado_por, solicitado_em, aprovado_por,
  aprovado_em, conta_id, liberado_por, liberado_em`
const paraPedido = (linha: LinhaPedido): PedidoAbertura =>
  pedidoAberturaSchema.parse({
    id: linha.id,
    parceiro: linha.parceiro_id,
    empresa: linha.empresa_id,
    situacao: linha.situacao,
    solicitadoPor: linha.solicitado_por,
    solicitadoEm: linha.solicitado_em.toISOString(),
    aprovadoPor: linha.aprovado_por,
    aprovadoEm: linha.aprovado_em?.toISOString() ?? null,
    conta: linha.conta_id,
    liberadoPor: linha.liberado_por,
    liberadoEm: linha.liberado_em?.toISOString() ?? null,
  })

interface LinhaVinculo {
  id: string
  parceiro_id: string
  conta_id: string
  pessoa: string
  nome: string
  perfil: string
  poderes: string[]
  vinculado_por: string
  vinculado_em: Date
}
const COLUNAS_VINCULO = `id, parceiro_id, conta_id, pessoa, nome, perfil, poderes, vinculado_por, vinculado_em`
const paraVinculo = (linha: LinhaVinculo): VinculoMaster =>
  vinculoMasterSchema.parse({
    id: linha.id,
    parceiro: linha.parceiro_id,
    conta: linha.conta_id,
    pessoa: linha.pessoa,
    nome: linha.nome,
    perfil: linha.perfil,
    poderes: linha.poderes,
    vinculadoPor: linha.vinculado_por,
    vinculadoEm: linha.vinculado_em.toISOString(),
  })

/** O que a escrita precisa travar e ler (6.1, passo 2). */
interface Plano {
  /** Jornada PJ: trava a linha do parceiro, para duas escritas sobre a mesma empresa não se cruzarem. */
  jornada?: true
  contas?: string[]
  /** Aprovação da abertura: lê (sem travar) as contas do parceiro, para numerar a nova e achar a que já nasceu. */
  numeracao?: true
  /** Boleto: trava a conta dele e a interna de cobrança. */
  boleto?: string
  /** Operação a estornar: trava as contas de todos os lançamentos dela. */
  operacao?: string
}

/** Fotografia do recorte antes do efeito, para gravar só o que mudou. */
interface Antes {
  operacoes: Set<string>
  lancamentos: Set<string>
  contas: Map<string, { saldo: number; versao: number; situacao: string }>
  boletos: Map<string, string>
  configuracoes: number
  habilitacoes: number
  /** Empresa por id, como JSON, para gravar só as que mudaram. */
  empresas: Map<string, string>
  /** Pedido por id, como JSON; o vínculo só por id (não muda depois de criado). */
  pedidos: Map<string, string>
  vinculos: Set<string>
}

export function repositorioPostgres(pool: pg.Pool, opcoes: OpcoesPostgres = {}): RepositorioCore {
  const agora = opcoes.agora ?? (() => new Date())
  let versaoServidor: number | undefined

  /**
   * Transação com os tetos da 6.1: dinheiro com `statement_timeout` de 5 s e `lock_timeout` de 2 s;
   * toda transação com teto de 60 s (`transaction_timeout` no Postgres 17 ou mais novo).
   */
  async function transacao<T>(dinheiro: boolean, executar: (c: Cliente) => Promise<T>): Promise<T> {
    const c = await pool.connect()
    let descartar = false
    try {
      versaoServidor ??= Number(
        (await c.query<{ server_version_num: string }>('SHOW server_version_num')).rows[0]
          ?.server_version_num,
      )
      const teto =
        versaoServidor >= 170000
          ? "SET LOCAL transaction_timeout = '60s'"
          : "SET LOCAL idle_in_transaction_session_timeout = '60s'"
      await c.query(
        'BEGIN; ' +
          (dinheiro
            ? "SET LOCAL lock_timeout = '2s'; SET LOCAL statement_timeout = '5s'; "
            : "SET LOCAL lock_timeout = '2s'; SET LOCAL statement_timeout = '60s'; ") +
          teto,
      )
      const resultado = await executar(c)
      await c.query('COMMIT')
      return resultado
    } catch (erro) {
      try {
        await c.query('ROLLBACK')
      } catch {
        descartar = true // a conexão não responde: sai do pool
      }
      throw erro
    } finally {
      c.release(descartar)
    }
  }

  async function gravarTrilhaDe(c: Cliente, entrada: EntradaTrilha, instante: Date) {
    opcoes.ganchos?.antesDeGravar?.(entrada)
    await inserirTrilha(c, entrada, instante)
  }

  async function travarELer(c: Cliente, parceiro: string, plano: Plano): Promise<Estado> {
    const ids = new Set(plano.contas ?? [])
    if (plano.boleto) {
      const achou = await c.query<{ conta_id: string }>(
        'SELECT conta_id FROM core.boleto_simulado WHERE id = $1 AND parceiro_id = $2',
        [plano.boleto, parceiro],
      )
      if (achou.rows[0]) {
        ids.add(achou.rows[0].conta_id)
        ids.add(idInterna(parceiro, 'cobranca'))
      }
    }
    if (plano.operacao) {
      const achou = await c.query<{ conta_id: string }>(
        'SELECT DISTINCT conta_id FROM core.lancamento WHERE operacao_id = $1 AND parceiro_id = $2',
        [plano.operacao, parceiro],
      )
      for (const linha of achou.rows) ids.add(linha.conta_id)
    }
    if (plano.jornada)
      await c.query('SELECT 1 FROM core.parceiro WHERE id = $1 FOR UPDATE', [parceiro])
    // Trava em ordem crescente de id: A→B e B→A ao mesmo tempo travam na mesma ordem (sem impasse).
    const contas = await c.query<LinhaConta>(
      `SELECT ${COLUNAS_CONTA} FROM core.conta
       WHERE parceiro_id = $1 AND id = ANY($2::text[]) ORDER BY id FOR UPDATE`,
      [parceiro, [...ids]],
    )
    // Só a aprovação da abertura precisa das demais contas do parceiro (números usados); sem travar:
    // a trava da linha do parceiro já serializa quem abre conta, e o `UNIQUE` barra o resto.
    const numeradas = plano.numeracao
      ? await c.query<LinhaConta>(
          `SELECT ${COLUNAS_CONTA} FROM core.conta
           WHERE parceiro_id = $1 AND natureza = 'cliente' ORDER BY ordem`,
          [parceiro],
        )
      : { rows: [] as LinhaConta[] }
    const todasAsContas = new Map<string, LinhaConta>()
    for (const linha of [...contas.rows, ...numeradas.rows]) todasAsContas.set(linha.id, linha)
    const linhasDeConta = [...todasAsContas.values()]
    // Daqui em diante tudo é lido com as contas travadas.
    const parceiros = await c.query<{ id: string; nome: string; situacao: 'ativo' | 'suspenso' }>(
      'SELECT id, nome, situacao FROM core.parceiro WHERE id = $1',
      [parceiro],
    )
    const vigente = await c.query<{
      versao: number
      dados: unknown
      criado_em: Date
      criado_por: string
    }>(
      `SELECT versao, dados, criado_em, criado_por FROM core.parceiro_configuracao
       WHERE parceiro_id = $1 ORDER BY versao DESC LIMIT 1`,
      [parceiro],
    )
    const boletos = plano.boleto
      ? await c.query<LinhaBoleto>(
          `SELECT ${COLUNAS_BOLETO} FROM core.boleto_simulado WHERE id = $1 AND parceiro_id = $2`,
          [plano.boleto, parceiro],
        )
      : { rows: [] as LinhaBoleto[] }
    const operacoes = plano.operacao
      ? await c.query<LinhaOperacao>(
          `SELECT ${COLUNAS_OPERACAO} FROM core.operacao
           WHERE parceiro_id = $1 AND (id = $2 OR estorno_de = $2)`,
          [parceiro, plano.operacao],
        )
      : { rows: [] as LinhaOperacao[] }
    // Mais novo primeiro, como o estado em arquivo (o estorno refaz os lançamentos na ordem inversa).
    const lancamentos = plano.operacao
      ? await c.query<LinhaLancamento>(
          `SELECT ${COLUNAS_LANCAMENTO} FROM core.lancamento
           WHERE parceiro_id = $1 AND operacao_id = $2 ORDER BY ordem DESC`,
          [parceiro, plano.operacao],
        )
      : { rows: [] as LinhaLancamento[] }
    const habilitacoes = plano.jornada
      ? await c.query<{
          parceiro_id: string
          habilitado_por: string
          habilitado_em: Date
          motivo: string
        }>(
          `SELECT parceiro_id, habilitado_por, habilitado_em, motivo
           FROM core.parceiro_habilitacao WHERE parceiro_id = $1`,
          [parceiro],
        )
      : { rows: [] }
    const empresas = plano.jornada
      ? await c.query<LinhaEmpresa>(
          `SELECT ${COLUNAS_EMPRESA} FROM core.empresa WHERE parceiro_id = $1 ORDER BY ordem`,
          [parceiro],
        )
      : { rows: [] as LinhaEmpresa[] }
    const pedidos = plano.jornada
      ? await c.query<LinhaPedido>(
          `SELECT ${COLUNAS_PEDIDO} FROM core.pedido_abertura WHERE parceiro_id = $1 ORDER BY ordem`,
          [parceiro],
        )
      : { rows: [] as LinhaPedido[] }
    const vinculos = plano.jornada
      ? await c.query<LinhaVinculo>(
          `SELECT ${COLUNAS_VINCULO} FROM core.vinculo_master WHERE parceiro_id = $1 ORDER BY ordem`,
          [parceiro],
        )
      : { rows: [] as LinhaVinculo[] }
    return {
      habilitacoes: habilitacoes.rows.map((linha) =>
        habilitacaoSchema.parse({
          parceiro: linha.parceiro_id,
          habilitadoPor: linha.habilitado_por,
          habilitadoEm: linha.habilitado_em.toISOString(),
          motivo: linha.motivo,
        }),
      ),
      empresas: empresas.rows.map(paraEmpresa),
      pedidosAbertura: pedidos.rows.map(paraPedido),
      vinculosMaster: vinculos.rows.map(paraVinculo),
      parceiros: parceiros.rows,
      configuracoes: vigente.rows.map((linha) =>
        configuracaoParceiroVersaoSchema.parse({
          parceiro,
          versao: linha.versao,
          dados: linha.dados,
          criadoEm: linha.criado_em.toISOString(),
          criadoPor: linha.criado_por,
        }),
      ),
      boletos: boletos.rows.map(paraBoleto),
      contas: linhasDeConta.filter((linha) => linha.natureza === 'cliente').map(paraConta),
      internas: linhasDeConta.filter((linha) => linha.natureza === 'interna').map(paraConta),
      operacoes: operacoes.rows.map(paraOperacao),
      lancamentos: lancamentos.rows.map(paraLancamento),
      idempotencia: [],
      trilha: [],
      cobranca: estadoCobrancaVazio(),
    }
  }

  const fotografar = (estado: Estado): Antes => ({
    operacoes: new Set(estado.operacoes.map((item) => item.id)),
    lancamentos: new Set(estado.lancamentos.map((item) => item.id)),
    contas: new Map(
      [...estado.contas, ...estado.internas].map((conta) => [
        conta.id,
        { saldo: conta.saldo, versao: conta.versao, situacao: conta.situacao },
      ]),
    ),
    boletos: new Map(estado.boletos.map((boleto) => [boleto.id, boleto.status])),
    configuracoes: estado.configuracoes.length,
    habilitacoes: estado.habilitacoes.length,
    empresas: new Map(estado.empresas.map((empresa) => [empresa.id, JSON.stringify(empresa)])),
    pedidos: new Map(estado.pedidosAbertura.map((pedido) => [pedido.id, JSON.stringify(pedido)])),
    vinculos: new Set(estado.vinculosMaster.map((vinculo) => vinculo.id)),
  })

  /** Grava o que o efeito mudou no recorte: operação, lançamentos, saldo e versão, boleto, configuração. */
  async function gravarMudancas(
    c: Cliente,
    parceiro: string,
    estado: Estado,
    antes: Antes,
    instante: Date,
    motivoConfiguracao: string,
  ) {
    for (const operacao of estado.operacoes.filter((item) => !antes.operacoes.has(item.id)))
      await inserirOperacao(c, operacao)
    // O estado guarda o mais novo primeiro; a gravação segue a ordem em que foram lançados.
    const versoes = new Map([...antes.contas].map(([id, conta]) => [id, conta.versao]))
    const novos = estado.lancamentos.filter((item) => !antes.lancamentos.has(item.id)).toReversed()
    for (const lancamento of novos) {
      const versao = (versoes.get(lancamento.conta) ?? 0) + 1
      versoes.set(lancamento.conta, versao)
      await inserirLancamento(c, parceiro, lancamento, versao, instante.toISOString())
    }
    for (const conta of [...estado.contas, ...estado.internas]) {
      const anterior = antes.contas.get(conta.id)
      if (!anterior) {
        await inserirConta(c, conta, instante) // conta nascida da aprovação do pedido (P136)
        continue
      }
      if (
        anterior.saldo === conta.saldo &&
        anterior.versao === conta.versao &&
        anterior.situacao === conta.situacao
      )
        continue
      await c.query(
        `UPDATE core.conta SET saldo_centavos = $3, versao = $4, situacao = $5
         WHERE id = $1 AND parceiro_id = $2`,
        [conta.id, parceiro, conta.saldo, conta.versao, conta.situacao],
      )
    }
    for (const boleto of estado.boletos) {
      if (antes.boletos.get(boleto.id) === boleto.status) continue
      await c.query(
        'UPDATE core.boleto_simulado SET status = $3 WHERE id = $1 AND parceiro_id = $2',
        [boleto.id, parceiro, boleto.status],
      )
    }
    for (const configuracao of estado.configuracoes.slice(antes.configuracoes))
      await inserirConfiguracao(c, configuracao, motivoConfiguracao)
    for (const habilitacao of estado.habilitacoes.slice(antes.habilitacoes))
      await inserirHabilitacao(c, habilitacao)
    for (const empresa of estado.empresas) {
      const anterior = antes.empresas.get(empresa.id)
      if (anterior === undefined) await inserirEmpresa(c, empresa)
      else if (anterior !== JSON.stringify(empresa)) await atualizarEmpresa(c, empresa)
    }
    // Pedido e vínculo vêm depois da empresa e da conta de que dependem (chaves estrangeiras).
    for (const pedido of estado.pedidosAbertura) {
      const anterior = antes.pedidos.get(pedido.id)
      if (anterior === undefined) await inserirPedido(c, pedido)
      else if (anterior !== JSON.stringify(pedido)) await atualizarPedido(c, pedido)
    }
    for (const vinculo of estado.vinculosMaster)
      if (!antes.vinculos.has(vinculo.id)) await inserirVinculoMaster(c, vinculo)
  }

  async function parceiroExiste(c: Cliente, parceiro: string) {
    const achou = await c.query('SELECT 1 FROM core.parceiro WHERE id = $1', [parceiro])
    return achou.rowCount === 1
  }

  function doParceiro(parceiro: string): RepositorioParceiro {
    /** Leitura: não trava; vê a fotografia confirmada (6.1). */
    async function leitura<T>(ler: (c: Cliente) => Promise<T>): Promise<T> {
      try {
        return await transacao(false, async (c) => {
          if (!(await parceiroExiste(c, parceiro))) throw new ErroCore('parceiro_indisponivel')
          return ler(c)
        })
      } catch (erro) {
        throw traduzir(erro)
      }
    }
    async function contaDoParceiro(c: Cliente, id: string) {
      const achou = await c.query<LinhaConta>(
        `SELECT ${COLUNAS_CONTA} FROM core.conta
         WHERE id = $1 AND parceiro_id = $2 AND natureza = 'cliente'`,
        [id, parceiro],
      )
      if (!achou.rows[0]) throw new ErroCore('conta_inexistente')
      return paraConta(achou.rows[0])
    }
    /** Situação e vínculo numa consulta só; recusa igual à do saldo (B-1) para quem não pode ler. */
    async function contaLegivel(c: Cliente, id: string, leitor: Leitor) {
      const achou = await c.query<{ situacao: string; vinculado: boolean }>(
        `SELECT c.situacao,
                EXISTS (SELECT 1 FROM core.vinculo_master v
                        WHERE v.conta_id = c.id AND v.parceiro_id = c.parceiro_id
                          AND v.pessoa = $3) AS vinculado
         FROM core.conta c
         WHERE c.id = $1 AND c.parceiro_id = $2 AND c.natureza = 'cliente'`,
        [id, parceiro, leitor.ator ?? null],
      )
      const linha = achou.rows[0]
      if (!linha || !podeLer(linha, linha.vinculado ? [leitor.ator!] : [], leitor))
        throw contaNaoApareceAoLeitor()
    }

    /** Roteiro de toda escrita (6.1 e 6.2): idempotência, trava, regras, gravação, idempotência, trilha. */
    async function escrever<T>(
      contexto: Contexto,
      corpoNormalizado: unknown,
      statusOk: 200 | 201,
      plano: Plano,
      efeito: (estado: Estado, instante: Date) => Efeito<T>,
      motivoConfiguracao = '',
      /** Escrita da cobrança: a frente trava e grava com o cliente da transação, sem recorte de estado. */
      comCliente?: (c: Cliente, instante: Date) => Promise<Efeito<T>>,
    ): Promise<Resultado<T>> {
      const { chave, rota } = contexto
      const resumo = resumoDoPedido(rota, contexto.ator, corpoNormalizado)
      const trilhaDe = (
        entrada: Pick<EntradaTrilha, 'acao' | 'operacao' | 'antes' | 'depois'>,
      ): EntradaTrilha => ({
        parceiro,
        ator: contexto.ator,
        canal: contexto.canal,
        requisicao: contexto.requisicao,
        motivo: contexto.motivo,
        ...entrada,
      })

      async function principal(c: Cliente): Promise<Resultado<T> | typeof CHAVE_EM_USO> {
        if (!(await parceiroExiste(c, parceiro))) throw new ErroCore('parceiro_indisponivel')
        if (chave) {
          const anterior = await c.query<{
            resumo_pedido: string
            status_http: number
            resposta: T
          }>(
            `SELECT resumo_pedido, status_http, resposta FROM core.idempotencia
             WHERE parceiro_id = $1 AND escopo = $2 AND chave = $3`,
            [parceiro, rota, chave],
          )
          const guardada = anterior.rows[0]
          if (guardada) {
            if (guardada.resumo_pedido !== resumo) return CHAVE_EM_USO
            return { status: guardada.status_http, corpo: guardada.resposta, repetida: true }
          }
        }
        const instante = agora()
        let resultado: Efeito<T>
        if (comCliente) resultado = await comCliente(c, instante)
        else {
          const estado = await travarELer(c, parceiro, plano)
          const antes = fotografar(estado)
          resultado = efeito(estado, instante)
          await gravarMudancas(c, parceiro, estado, antes, instante, motivoConfiguracao)
        }
        if (chave)
          await c.query(
            `INSERT INTO core.idempotencia (parceiro_id, escopo, chave, resumo_pedido, status_http,
               resposta, operacao_id, ator_id, criado_em)
             VALUES ($1, $2, $3, $4, $5, $6::jsonb, $7, $8, $9::timestamptz)`,
            [
              parceiro,
              rota,
              chave,
              resumo,
              statusOk,
              JSON.stringify(resultado.corpo ?? null),
              resultado.operacao ?? null,
              contexto.ator,
              instante.toISOString(),
            ],
          )
        if (resultado.acao)
          await gravarTrilhaDe(
            c,
            trilhaDe({
              acao: resultado.acao,
              operacao: resultado.operacao,
              antes: resultado.antes,
              depois: resultado.depois,
            }),
            instante,
          )
        return { status: statusOk, corpo: resultado.corpo, repetida: false }
      }

      /** Erro de negócio com chave: guarda a recusa numa transação curta, depois de desfazer tudo (6.2). */
      async function guardarRecusa(erro: ErroCore): Promise<Resultado<T>> {
        const corpo = {
          erro: erro.erro,
          mensagem: erro.message,
          ...(erro.detalhes && { detalhes: erro.detalhes }),
        }
        await transacao(true, async (c) => {
          const instante = agora()
          await c.query(
            `INSERT INTO core.idempotencia (parceiro_id, escopo, chave, resumo_pedido, status_http,
               resposta, operacao_id, ator_id, criado_em)
             VALUES ($1, $2, $3, $4, $5, $6::jsonb, NULL, $7, $8::timestamptz)`,
            [
              parceiro,
              rota,
              chave,
              resumo,
              erro.status,
              JSON.stringify(corpo),
              contexto.ator,
              instante,
            ],
          )
          await gravarTrilhaDe(
            c,
            trilhaDe({ acao: 'operacao.recusar', depois: { erro: erro.erro, rota } }),
            instante,
          )
        })
        return { status: erro.status, corpo: corpo as T, repetida: false }
      }

      for (let tentativa = 1; ; tentativa++) {
        let resultado: Resultado<T> | typeof CHAVE_EM_USO
        try {
          resultado = await transacao(true, principal)
        } catch (bruto) {
          if (repetivel(bruto)) {
            // Impasse ou falha de serialização: repete a transação inteira (6.1).
            if (tentativa > REPETICOES) throw new ErroCore('tente_novamente')
            await esperar(20 + Math.random() * 80)
            continue
          }
          // Outra tentativa com a mesma chave confirmou no meio: relê e devolve a resposta guardada.
          if (idempotenciaRepetida(bruto) && tentativa <= REPETICOES + 2) continue
          const erro = traduzir(bruto)
          if (!(erro instanceof ErroCore) || !chave || ![409, 422].includes(erro.status)) throw erro
          try {
            return await guardarRecusa(erro)
          } catch (segundo) {
            if (idempotenciaRepetida(segundo) && tentativa <= REPETICOES + 2) continue
            throw traduzir(segundo)
          }
        }
        if (resultado === CHAVE_EM_USO) throw new ErroCore('chave_em_uso')
        return resultado
      }
    }

    return {
      situacao: async (): Promise<SituacaoParceiro | null> => {
        try {
          return await transacao(false, async (c) => {
            const achou = await c.query<{ situacao: 'ativo' | 'suspenso'; configurado: boolean }>(
              `SELECT situacao, EXISTS (SELECT 1 FROM core.parceiro_configuracao
                 WHERE parceiro_id = p.id) AS configurado
               FROM core.parceiro p WHERE id = $1`,
              [parceiro],
            )
            return achou.rows[0] ?? null
          })
        } catch (erro) {
          throw traduzir(erro)
        }
      },
      conta: (id) => leitura(async (c) => contaCoreSchema.parse(await contaDoParceiro(c, id))),
      listarContas: () =>
        leitura(async (c) => {
          const achou = await c.query<LinhaConta>(
            `SELECT ${COLUNAS_CONTA} FROM core.conta
             WHERE parceiro_id = $1 AND natureza = 'cliente' ORDER BY ordem`,
            [parceiro],
          )
          return achou.rows.map((linha) => contaCoreSchema.parse(paraConta(linha)))
        }),
      lancamentos: (id, { de, ate }) =>
        leitura(async (c) => {
          await contaDoParceiro(c, id)
          const achou = await c.query<LinhaLancamento>(
            `SELECT ${COLUNAS_LANCAMENTO} FROM core.lancamento
             WHERE conta_id = $1 AND parceiro_id = $2
               AND ($3::date IS NULL OR data_contabil >= $3::date)
               AND ($4::date IS NULL OR data_contabil <= $4::date)
             ORDER BY data_contabil DESC, versao_conta DESC`,
            [id, parceiro, de ?? null, ate ?? null],
          )
          return achou.rows.map(paraLancamento)
        }),
      saldo: (id, leitor, em) =>
        leitura(async (c) => {
          // Uma consulta só: situação, vínculo e saldo vêm do mesmo instante.
          const achou = await c.query<{
            situacao: string
            saldo: string
            vinculado: boolean
            saldo_em: string | null
          }>(
            `SELECT c.situacao, c.saldo_centavos::text AS saldo,
                    EXISTS (SELECT 1 FROM core.vinculo_master v
                            WHERE v.conta_id = c.id AND v.parceiro_id = c.parceiro_id
                              AND v.pessoa = $3) AS vinculado,
                    (SELECT l.saldo_apos_centavos::text FROM core.lancamento l
                     WHERE l.conta_id = c.id AND l.parceiro_id = c.parceiro_id
                       AND ($4::date IS NULL OR l.data_contabil <= $4::date)
                     ORDER BY l.versao_conta DESC LIMIT 1) AS saldo_em
             FROM core.conta c
             WHERE c.id = $1 AND c.parceiro_id = $2 AND c.natureza = 'cliente'`,
            [id, parceiro, leitor.ator ?? null, em ?? null],
          )
          const linha = achou.rows[0]
          if (!linha || !podeLer(linha, linha.vinculado ? [leitor.ator!] : [], leitor))
            throw contaNaoApareceAoLeitor()
          conferirDataDoSaldo(em, hoje(agora()))
          return montarSaldo(id, inteiro(em ? (linha.saldo_em ?? '0') : linha.saldo), em)
        }),
      extrato: (id, leitor, filtros) =>
        leitura(async (c) => {
          await contaLegivel(c, id, leitor)
          const periodo = periodoDoExtrato(filtros.de, filtros.ate, hoje(agora()))
          // O corte da primeira página: tudo abaixo filtra `versao_conta <= corte` (P-10).
          const corte =
            filtros.ateVersao ??
            inteiro(
              (
                await c.query<{ maior: string }>(
                  `SELECT COALESCE(MAX(versao_conta), 0)::text AS maior FROM core.lancamento
                   WHERE conta_id = $1 AND parceiro_id = $2`,
                  [id, parceiro],
                )
              ).rows[0].maior,
            )
          const { where, valores } = condicoesDoExtrato(id, parceiro, corte, periodo, filtros)
          const pagina = filtros.pagina ?? 1
          const tamanho = filtros.tamanho ?? TAMANHO_PADRAO_DO_EXTRATO
          const totais = await c.query<{ total: string; entradas: string; saidas: string }>(
            `SELECT count(*)::text AS total,
                    COALESCE(sum(valor_centavos) FILTER (WHERE valor_centavos > 0), 0)::text AS entradas,
                    COALESCE(-sum(valor_centavos) FILTER (WHERE valor_centavos < 0), 0)::text AS saidas
             FROM core.lancamento WHERE ${where}`,
            valores,
          )
          const itens = await c.query<LinhaLancamento>(
            `SELECT ${COLUNAS_LANCAMENTO} FROM core.lancamento WHERE ${where}
             ORDER BY versao_conta DESC
             LIMIT ${tamanho} OFFSET ${(pagina - 1) * tamanho}`,
            valores,
          )
          // Saldos do período: da conta inteira, sem os outros filtros (C-14), no mesmo corte.
          const saldos = await c.query<{ inicial: string | null; final: string | null }>(
            `SELECT (SELECT saldo_apos_centavos::text FROM core.lancamento
                     WHERE conta_id = $1 AND parceiro_id = $2 AND versao_conta <= $3
                       AND data_contabil < $4::date
                     ORDER BY versao_conta DESC LIMIT 1) AS inicial,
                    (SELECT saldo_apos_centavos::text FROM core.lancamento
                     WHERE conta_id = $1 AND parceiro_id = $2 AND versao_conta <= $3
                       AND data_contabil <= $5::date
                     ORDER BY versao_conta DESC LIMIT 1) AS final`,
            [id, parceiro, corte, periodo.de, periodo.ate],
          )
          const soma = totais.rows[0]
          return paginaExtratoCoreSchema.parse({
            itens: itens.rows.map((linha) =>
              lancamentoExtratoCoreSchema.parse(paraLancamento(linha)),
            ),
            total: inteiro(soma.total),
            pagina,
            tamanho,
            ...periodo,
            entradas: inteiro(soma.entradas),
            saidas: inteiro(soma.saidas),
            saldoInicial: inteiro(saldos.rows[0].inicial ?? '0'),
            saldoFinal: inteiro(saldos.rows[0].final ?? '0'),
            ateVersao: corte,
          })
        }),
      lancamento: (id, leitor, lancamento) =>
        leitura(async (c) => {
          await contaLegivel(c, id, leitor)
          const achou = await c.query<LinhaLancamento>(
            `SELECT ${COLUNAS_LANCAMENTO} FROM core.lancamento
             WHERE id = $1 AND conta_id = $2 AND parceiro_id = $3`,
            [lancamento, id, parceiro],
          )
          if (!achou.rows[0]) throw lancamentoNaoApareceAoLeitor()
          return lancamentoExtratoCoreSchema.parse(paraLancamento(achou.rows[0]))
        }),
      listarBoletos: (status) =>
        leitura(async (c) => {
          const achou = await c.query<LinhaBoleto>(
            `SELECT ${COLUNAS_BOLETO} FROM core.boleto_simulado
             WHERE parceiro_id = $1 AND ($2::text IS NULL OR status = $2) ORDER BY ordem`,
            [parceiro, status ?? null],
          )
          return achou.rows.map(paraBoleto)
        }),
      transferir: (entrada, contexto) => {
        const transferencia = transferenciaCoreSchema.parse(entrada)
        const { idempotencia: _chave, ...corpo } = transferencia
        return escrever(
          contexto,
          corpo,
          201,
          { contas: [transferencia.origem, transferencia.destino] },
          (estado, instante) =>
            efeitoTransferir({ parceiro, contexto, estado, instante }, transferencia, corpo),
        )
      },
      ajustar: (entrada, contexto) => {
        const ajuste = ajusteCoreSchema.parse(entrada)
        return escrever(
          contexto,
          ajuste,
          201,
          { contas: [ajuste.conta, idInterna(parceiro, 'ajustes')] },
          (estado, instante) => efeitoAjustar({ parceiro, contexto, estado, instante }, ajuste),
        )
      },
      compensar: (id, contexto) =>
        escrever(contexto, { boleto: id }, 200, { boleto: id }, (estado, instante) =>
          efeitoCompensar({ parceiro, contexto, estado, instante }, id),
        ),
      estornar: (entrada, contexto) => {
        const estorno = estornoCoreSchema.parse(entrada)
        return escrever(
          contexto,
          estorno,
          201,
          { operacao: estorno.operacao },
          (estado, instante) => efeitoEstornar({ parceiro, contexto, estado, instante }, estorno),
        )
      },
      configuracao: () =>
        leitura(async (c) => {
          const achou = await c.query<{
            versao: number
            dados: unknown
            criado_em: Date
            criado_por: string
          }>(
            `SELECT versao, dados, criado_em, criado_por FROM core.parceiro_configuracao
             WHERE parceiro_id = $1 ORDER BY versao DESC LIMIT 1`,
            [parceiro],
          )
          const linha = achou.rows[0]
          if (!linha) throw new ErroCore('parceiro_indisponivel')
          return configuracaoParceiroVersaoSchema.parse({
            parceiro,
            versao: linha.versao,
            dados: linha.dados,
            criadoEm: linha.criado_em.toISOString(),
            criadoPor: linha.criado_por,
          })
        }),
      gravarConfiguracao: (entrada, contexto) => {
        const nova = novaConfiguracaoParceiroSchema.parse(entrada)
        return escrever(
          contexto,
          nova,
          201,
          {},
          (estado, instante) => efeitoConfiguracao({ parceiro, contexto, estado, instante }, nova),
          nova.motivo,
        )
      },
      habilitar: (motivo, contexto) =>
        escrever(contexto, { motivo }, 201, { jornada: true }, (estado, instante) =>
          efeitoHabilitarParceiro({ parceiro, contexto, estado, instante }, motivo),
        ) as Promise<Resultado<Habilitacao>>,
      cadastrarEmpresa: (entrada, contexto) => {
        const nova = novaEmpresaSchema.parse(entrada)
        return escrever(contexto, nova, 201, { jornada: true }, (estado, instante) =>
          efeitoCadastrarEmpresa({ parceiro, contexto, estado, instante }, nova),
        ) as Promise<Resultado<Empresa>>
      },
      empresa: (id) =>
        leitura(async (c) => {
          const achou = await c.query<LinhaEmpresa>(
            `SELECT ${COLUNAS_EMPRESA} FROM core.empresa WHERE id = $1 AND parceiro_id = $2`,
            [id, parceiro],
          )
          return obterEmpresa(achou.rows.map(paraEmpresa), parceiro, id)
        }),
      verificarEmpresa: (id, entrada, contexto) => {
        const verificacao = verificacaoEmpresaSchema.parse(entrada)
        return escrever(
          contexto,
          { empresa: id, ...verificacao },
          201,
          { jornada: true },
          (estado, instante) =>
            efeitoVerificarEmpresa({ parceiro, contexto, estado, instante }, id, verificacao),
        ) as Promise<Resultado<Empresa>>
      },
      pedirAbertura: (id, contexto) =>
        escrever(contexto, { empresa: id }, 201, { jornada: true }, (estado, instante) =>
          efeitoAbrirConta({ parceiro, contexto, estado, instante }, id),
        ) as Promise<Resultado<AberturaAceita>>,
      pedido: (id) =>
        leitura(async (c) => {
          const achou = await c.query<LinhaPedido>(
            `SELECT ${COLUNAS_PEDIDO} FROM core.pedido_abertura WHERE id = $1 AND parceiro_id = $2`,
            [id, parceiro],
          )
          const pedidos = achou.rows.map(paraPedido)
          const contaId = pedidos[0]?.conta
          const contas = contaId
            ? await c.query<LinhaConta>(
                `SELECT ${COLUNAS_CONTA} FROM core.conta WHERE id = $1 AND parceiro_id = $2`,
                [contaId, parceiro],
              )
            : { rows: [] as LinhaConta[] }
          const vinculos = contaId
            ? await c.query<LinhaVinculo>(
                `SELECT ${COLUNAS_VINCULO} FROM core.vinculo_master
                 WHERE conta_id = $1 AND parceiro_id = $2 ORDER BY ordem`,
                [contaId, parceiro],
              )
            : { rows: [] as LinhaVinculo[] }
          return obterPedido(
            {
              contas: contas.rows.map(paraConta),
              pedidosAbertura: pedidos,
              vinculosMaster: vinculos.rows.map(paraVinculo),
            } as Estado,
            parceiro,
            id,
          )
        }),
      aprovarAbertura: (id, entrada, contexto) => {
        const aprovacao = aprovacaoAberturaSchema.parse(entrada)
        return escrever(
          contexto,
          { pedido: id, ...aprovacao },
          201,
          { jornada: true, numeracao: true },
          (estado, instante) =>
            efeitoAprovarAbertura({ parceiro, contexto, estado, instante }, id, aprovacao),
        ) as Promise<Resultado<PedidoConta>>
      },
      vincularMaster: (conta, entrada, contexto) => {
        const novo = novoMasterSchema.parse(entrada)
        return escrever(
          contexto,
          { conta, ...novo },
          201,
          { jornada: true, contas: [conta] },
          (estado, instante) =>
            efeitoVincularMaster({ parceiro, contexto, estado, instante }, conta, novo),
        ) as Promise<Resultado<PedidoConta>>
      },
      liberarConta: (conta, entrada, contexto) => {
        const liberacao = liberacaoContaSchema.parse(entrada)
        return escrever(
          contexto,
          { conta, ...liberacao },
          201,
          { jornada: true, contas: [conta] },
          (estado, instante) =>
            efeitoLiberarConta({ parceiro, contexto, estado, instante }, conta, liberacao),
        ) as Promise<Resultado<PedidoConta>>
      },
      cobranca: () =>
        cobrancaEmPostgres({
          parceiro,
          agora,
          leitura,
          escrever: (contexto, corpo, statusOk, comCliente) =>
            escrever(
              contexto,
              corpo,
              statusOk,
              {},
              () => {
                throw new Error('Escrita da cobrança não usa o recorte de estado.')
              },
              '',
              comCliente,
            ),
        }),
    }
  }

  return {
    doParceiro,
    restaurar: async (contexto) => {
      const dono = opcoes.administracao
      if (!dono) throw new ErroCore('nao_encontrado')
      const c = await dono.connect()
      let descartar = false
      try {
        await c.query('BEGIN')
        const instante = agora()
        // O dono pode limpar; `core_app` não (P4). Só `demo` chega aqui (R-23).
        await c.query(`TRUNCATE ${TABELAS} RESTART IDENTITY`)
        const semente = estadoDaSemente(instante)
        await gravarEstado(c, semente, instante)
        await gravarCobranca(c, semente.cobranca)
        await gravarTrilhaDe(
          c,
          {
            parceiro: null,
            acao: 'semente.restaurar',
            ator: contexto.ator,
            canal: contexto.canal,
            requisicao: contexto.requisicao,
          },
          instante,
        )
        await c.query('COMMIT')
      } catch (erro) {
        try {
          await c.query('ROLLBACK')
        } catch {
          descartar = true
        }
        throw traduzir(erro)
      } finally {
        c.release(descartar)
      }
    },
    saude: async () => {
      await pool.query('SELECT 1')
    },
    registrarTrilha: async (entrada) => {
      try {
        await transacao(false, (c) => gravarTrilhaDe(c, entrada, agora()))
      } catch (erro) {
        throw traduzir(erro)
      }
    },
    trilha: () =>
      transacao(false, async (c): Promise<LinhaTrilha[]> => {
        const achou = await c.query<{
          seq: string
          quando: Date
          parceiro_id: string | null
          acao: string
          ator_tipo: string
          ator_id: string
          canal: string | null
          requisicao_id: string
          motivo: string | null
          alvo_tipo: string
          alvo_id: string
          antes: unknown
          depois: unknown
        }>('SELECT * FROM core.trilha ORDER BY seq')
        return achou.rows.map((linha) => ({
          seq: inteiro(linha.seq),
          quando: linha.quando.toISOString(),
          parceiro: linha.parceiro_id,
          acao: linha.acao,
          ator: juntarAtor(linha.ator_tipo, linha.ator_id),
          canal: linha.canal,
          requisicao: linha.requisicao_id,
          motivo: linha.motivo,
          operacao: linha.alvo_tipo === 'operacao' ? linha.alvo_id : null,
          antes: linha.antes,
          depois: linha.depois,
        }))
      }),
  }
}
