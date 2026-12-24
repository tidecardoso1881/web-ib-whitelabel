import type { Efeito } from '../efeitos.ts'
import { contaNaoApareceAoLeitor, podeLer } from '../leitura-conta.ts'
import type { Cliente } from '../postgres-escrita.ts'
import type { Contexto, Resultado } from '../repositorio.ts'
import type {
  BoletoDaCobranca,
  CedenteDaCobranca,
  CobrancaDoParceiro,
  PagadorDaCobranca,
} from './repositorio.ts'
import { boletoCobrancaArquivoSchema, boletoRegistroArquivoSchema } from './estado.ts'

// Implementação em Postgres da porta da cobrança (tabelas da `0010_cobranca_base`). O banco só
// guarda (P1): a regra de negócio fica nas frentes. Bigint chega como texto e vira inteiro seguro
// (T-07); data sai como `AAAA-MM-DD` (nunca `Date`, que depende do fuso do servidor).

export interface AmarracaoPostgres {
  parceiro: string
  /** Relógio do repositório; sem ele vale o relógio real. */
  agora?: () => Date
  leitura<T>(ler: (c: Cliente) => Promise<T>): Promise<T>
  escrever<T>(
    contexto: Contexto,
    corpoNormalizado: unknown,
    statusOk: 200 | 201,
    efeito: (c: Cliente, instante: Date) => Promise<Efeito<T>>,
  ): Promise<Resultado<T>>
}

/** Bigint do banco chega como texto; acima do inteiro seguro é defeito, nunca número arredondado. */
function inteiro(valor: string | number): number {
  const numero = Number(valor)
  if (!Number.isSafeInteger(numero)) throw new Error('Valor fora do intervalo de inteiros seguros.')
  return numero
}
const inteiroOuNulo = (valor: string | number | null) => (valor === null ? null : inteiro(valor))
const iso = (valor: Date) => valor.toISOString()
const isoOuNulo = (valor: Date | null) => (valor === null ? null : valor.toISOString())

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
const COLUNAS_CEDENTE = `id, conta_id, nome, documento, codigo_cedente, ultimo_nosso_numero::text,
  situacao, criado_por, criado_em`
const paraCedente = (linha: LinhaCedente): CedenteDaCobranca => ({
  id: linha.id,
  conta: linha.conta_id,
  nome: linha.nome,
  documento: linha.documento,
  codigoCedente: linha.codigo_cedente,
  ultimoNossoNumero: inteiro(linha.ultimo_nosso_numero),
  situacao: linha.situacao,
  criadoPor: linha.criado_por,
  criadoEm: iso(linha.criado_em),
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
const SELECIONAR_PAGADOR = `SELECT p.id, p.conta_id, v.versao, v.nome, v.documento, v.email, v.telefone,
       v.cep, v.endereco, v.grupo, p.criado_em
  FROM core.pagador p
  JOIN LATERAL (SELECT * FROM core.pagador_versao WHERE pagador_id = p.id
                ORDER BY versao DESC LIMIT 1) v ON true`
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
  criadoEm: iso(linha.criado_em),
})

interface LinhaBoleto {
  id: string
  parceiro_id: string
  conta_id: string
  cedente_id: string
  tipo: string
  serie_id: string | null
  parcela_numero: number | null
  pagador_id: string | null
  pagador: Record<string, unknown>
  descricao: string
  valor_original_centavos: string
  juros_pb_mes: number
  multa_pb: number
  desconto_pb: number
  desconto_ate: string | null
  situacao: string
  protesto: string
  negativacao: string
  negociado: boolean
  versao_registro: number
  link_id: string | null
  emitido_por: string
  sessao_emissao: string | null
  solicitacao_id: string
  data_emissao: string
  emitido_em: Date
  pago_em: Date | null
  valor_pago_centavos: string | null
  baixa_efetiva_id: string | null
  motivo_recusa: string | null
  atualizado_em: Date
  // Versão de registro vigente (`boleto_registro`).
  r_cedente_id: string
  r_nosso_numero: string
  r_valor_centavos: string
  r_vencimento: string
  r_linha_digitavel: string
  r_codigo_barras: string
  r_motivo: string
  r_instrucao_id: string | null
  r_criado_em: Date
}
const SELECIONAR_BOLETO = `SELECT b.id, b.parceiro_id, b.conta_id, b.cedente_id, b.tipo, b.serie_id,
       b.parcela_numero, b.pagador_id, b.pagador, b.descricao,
       b.valor_original_centavos::text, b.juros_pb_mes, b.multa_pb, b.desconto_pb,
       to_char(b.desconto_ate, 'YYYY-MM-DD') AS desconto_ate, b.situacao, b.protesto, b.negativacao,
       b.negociado, b.versao_registro, b.link_id, b.emitido_por, b.sessao_emissao, b.solicitacao_id,
       to_char(b.data_emissao, 'YYYY-MM-DD') AS data_emissao, b.emitido_em, b.pago_em,
       b.valor_pago_centavos::text, b.baixa_efetiva_id, b.motivo_recusa, b.atualizado_em,
       r.cedente_id AS r_cedente_id, r.nosso_numero AS r_nosso_numero,
       r.valor_centavos::text AS r_valor_centavos,
       to_char(r.vencimento, 'YYYY-MM-DD') AS r_vencimento,
       r.linha_digitavel AS r_linha_digitavel, r.codigo_barras AS r_codigo_barras,
       r.motivo AS r_motivo, r.instrucao_id AS r_instrucao_id, r.criado_em AS r_criado_em
  FROM core.boleto b
  JOIN core.boleto_registro r ON r.boleto_id = b.id AND r.versao = b.versao_registro`
const paraBoleto = (linha: LinhaBoleto): BoletoDaCobranca => ({
  ...boletoCobrancaArquivoSchema.parse({
    id: linha.id,
    parceiro: linha.parceiro_id,
    conta: linha.conta_id,
    cedente: linha.cedente_id,
    tipo: linha.tipo,
    serie: linha.serie_id,
    parcelaNumero: linha.parcela_numero,
    pagador: linha.pagador_id,
    pagadorFoto: linha.pagador,
    descricao: linha.descricao,
    valorOriginalCentavos: inteiro(linha.valor_original_centavos),
    jurosPbMes: linha.juros_pb_mes,
    multaPb: linha.multa_pb,
    descontoPb: linha.desconto_pb,
    descontoAte: linha.desconto_ate,
    situacao: linha.situacao,
    protesto: linha.protesto,
    negativacao: linha.negativacao,
    negociado: linha.negociado,
    versaoRegistro: linha.versao_registro,
    link: linha.link_id,
    emitidoPor: linha.emitido_por,
    sessaoEmissao: linha.sessao_emissao,
    solicitacao: linha.solicitacao_id,
    dataEmissao: linha.data_emissao,
    emitidoEm: iso(linha.emitido_em),
    pagoEm: isoOuNulo(linha.pago_em),
    valorPagoCentavos: inteiroOuNulo(linha.valor_pago_centavos),
    baixaEfetiva: linha.baixa_efetiva_id,
    motivoRecusa: linha.motivo_recusa,
    atualizadoEm: iso(linha.atualizado_em),
  }),
  registro: boletoRegistroArquivoSchema.parse({
    boleto: linha.id,
    versao: linha.versao_registro,
    parceiro: linha.parceiro_id,
    cedente: linha.r_cedente_id,
    nossoNumero: linha.r_nosso_numero,
    valorCentavos: inteiro(linha.r_valor_centavos),
    vencimento: linha.r_vencimento,
    linhaDigitavel: linha.r_linha_digitavel,
    codigoBarras: linha.r_codigo_barras,
    motivo: linha.r_motivo,
    instrucao: linha.r_instrucao_id,
    criadoEm: iso(linha.r_criado_em),
  }),
})

export function cobrancaEmPostgres({
  parceiro,
  agora = () => new Date(),
  leitura,
  escrever,
}: AmarracaoPostgres): CobrancaDoParceiro {
  return {
    armazenamento: 'postgres',
    escritaEmPostgres: { escrever, ler: leitura },
    agora,
    contaDoMaster: (conta, ator) =>
      leitura(async (c) => {
        const achou = await c.query<{ situacao: string; vinculado: boolean }>(
          `SELECT c.situacao,
                  EXISTS (SELECT 1 FROM core.vinculo_master v
                          WHERE v.conta_id = c.id AND v.parceiro_id = c.parceiro_id
                            AND v.pessoa = $3) AS vinculado
           FROM core.conta c
           WHERE c.id = $1 AND c.parceiro_id = $2 AND c.natureza = 'cliente'`,
          [conta, parceiro, ator ?? null],
        )
        const linha = achou.rows[0]
        if (!linha || !podeLer(linha, linha.vinculado ? [ator!] : [], { retaguarda: false, ator }))
          throw contaNaoApareceAoLeitor()
        return { id: conta, situacao: linha.situacao }
      }),
    cedentes: (conta) =>
      leitura(async (c) => {
        const achou = await c.query<LinhaCedente>(
          `SELECT ${COLUNAS_CEDENTE} FROM core.cedente
           WHERE parceiro_id = $1 AND conta_id = $2 ORDER BY ordem`,
          [parceiro, conta],
        )
        return achou.rows.map(paraCedente)
      }),
    cedente: (conta, id) =>
      leitura(async (c) => {
        const achou = await c.query<LinhaCedente>(
          `SELECT ${COLUNAS_CEDENTE} FROM core.cedente
           WHERE id = $1 AND parceiro_id = $2 AND conta_id = $3`,
          [id, parceiro, conta],
        )
        return achou.rows[0] ? paraCedente(achou.rows[0]) : null
      }),
    pagadores: (conta) =>
      leitura(async (c) => {
        const achou = await c.query<LinhaPagador>(
          `${SELECIONAR_PAGADOR} WHERE p.parceiro_id = $1 AND p.conta_id = $2 ORDER BY p.ordem`,
          [parceiro, conta],
        )
        return achou.rows.map(paraPagador)
      }),
    pagador: (conta, id) =>
      leitura(async (c) => {
        const achou = await c.query<LinhaPagador>(
          `${SELECIONAR_PAGADOR} WHERE p.id = $1 AND p.parceiro_id = $2 AND p.conta_id = $3`,
          [id, parceiro, conta],
        )
        return achou.rows[0] ? paraPagador(achou.rows[0]) : null
      }),
    grupos: (conta) =>
      leitura(async (c) => {
        const achou = await c.query<{ nome: string; criado_por: string; criado_em: Date }>(
          `SELECT nome, criado_por, criado_em FROM core.grupo_pagadores
           WHERE parceiro_id = $1 AND conta_id = $2 ORDER BY ordem`,
          [parceiro, conta],
        )
        return achou.rows.map((linha) => ({
          nome: linha.nome,
          criadoPor: linha.criado_por,
          criadoEm: iso(linha.criado_em),
        }))
      }),
    boletos: (conta) =>
      leitura(async (c) => {
        const achou = await c.query<LinhaBoleto>(
          `${SELECIONAR_BOLETO} WHERE b.parceiro_id = $1 AND b.conta_id = $2 ORDER BY b.ordem DESC`,
          [parceiro, conta],
        )
        return achou.rows.map(paraBoleto)
      }),
    boleto: (conta, id) =>
      leitura(async (c) => {
        const achou = await c.query<LinhaBoleto>(
          `${SELECIONAR_BOLETO} WHERE b.id = $1 AND b.parceiro_id = $2 AND b.conta_id = $3`,
          [id, parceiro, conta],
        )
        return achou.rows[0] ? paraBoleto(achou.rows[0]) : null
      }),
    feriados: () =>
      leitura(async (c) => {
        const achou = await c.query<{ data: string; nome: string }>(
          `SELECT to_char(data, 'YYYY-MM-DD') AS data, nome FROM core.feriado ORDER BY data`,
        )
        return achou.rows
      }),
  }
}
