import { configuracaoParceiroSchema } from '@ib/contratos/core-fundacao'
import { ErroCore } from '../../erro.ts'
import type { Cliente } from '../../postgres-escrita.ts'
import type { Contexto } from '../../repositorio.ts'
import type { CedenteDaCobranca, EscritaEmPostgres, PagadorDaCobranca } from '../repositorio.ts'
import { dataContabil } from './calendario.ts'
import { limiteDoBoleto } from './limite.ts'
import { planejarEmissao, type Plano } from './plano.ts'
import type { EmitirBoletosCore } from './tipos.ts'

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

interface LinhaPagador {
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

/** Bigint chega como texto; acima do inteiro seguro é defeito, nunca número arredondado (T-07). */
function inteiro(valor: string): number {
  const numero = Number(valor)
  if (!Number.isSafeInteger(numero)) throw new Error('Valor fora do intervalo de inteiros seguros.')
  return numero
}

const json = (valor: unknown) => JSON.stringify(valor ?? null)

/** Cedentes do pedido, travados (`FOR UPDATE`, em ordem de id: sem impasse entre emissões, CB-02). */
async function travarCedentes(
  c: Cliente,
  parceiro: string,
  conta: string,
  ids: readonly string[],
): Promise<Map<string, CedenteDaCobranca>> {
  const achou = await c.query<LinhaCedente>(
    `SELECT id, conta_id, nome, documento, codigo_cedente, ultimo_nosso_numero::text, situacao,
            criado_por, criado_em
       FROM core.cedente
      WHERE parceiro_id = $1 AND conta_id = $2 AND id = ANY($3::text[])
      ORDER BY id
        FOR UPDATE`,
    [parceiro, conta, ids],
  )
  return new Map(
    achou.rows.map((linha) => [
      linha.id,
      {
        id: linha.id,
        conta: linha.conta_id,
        nome: linha.nome,
        documento: linha.documento,
        codigoCedente: linha.codigo_cedente,
        ultimoNossoNumero: inteiro(linha.ultimo_nosso_numero),
        situacao: linha.situacao,
        criadoPor: linha.criado_por,
        criadoEm: linha.criado_em.toISOString(),
      },
    ]),
  )
}

async function pagadorCadastrado(
  c: Cliente,
  parceiro: string,
  conta: string,
  id: string,
): Promise<PagadorDaCobranca | null> {
  const achou = await c.query<LinhaPagador>(
    `SELECT p.conta_id, v.versao, v.nome, v.documento, v.email, v.telefone, v.cep, v.endereco,
            v.grupo, p.criado_em
       FROM core.pagador p
       JOIN LATERAL (SELECT * FROM core.pagador_versao WHERE pagador_id = p.id
                      ORDER BY versao DESC LIMIT 1) v ON true
      WHERE p.id = $1 AND p.parceiro_id = $2 AND p.conta_id = $3`,
    [id, parceiro, conta],
  )
  const linha = achou.rows[0]
  if (!linha) return null
  return {
    id,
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
  }
}

/** Grava o plano na ordem das chaves estrangeiras da `0010_cobranca_base`. */
async function gravar(c: Cliente, plano: Plano) {
  if (plano.pagadorNovo) {
    const { pagador, versao } = plano.pagadorNovo
    await c.query(
      `INSERT INTO core.pagador (id, parceiro_id, conta_id, criado_em)
       VALUES ($1, $2, $3, $4::timestamptz)`,
      [pagador.id, pagador.parceiro, pagador.conta, pagador.criadoEm],
    )
    await c.query(
      `INSERT INTO core.pagador_versao (pagador_id, versao, parceiro_id, conta_id, nome, documento,
         email, telefone, cep, endereco, grupo, ator_id, criado_em)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13::timestamptz)`,
      [
        versao.pagador,
        versao.versao,
        versao.parceiro,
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
  if (plano.serie)
    await c.query(
      `INSERT INTO core.serie_boletos (id, parceiro_id, conta_id, tipo, total, solicitacao_id, criado_em)
       VALUES ($1, $2, $3, $4, $5, $6, $7::timestamptz)`,
      [
        plano.serie.id,
        plano.serie.parceiro,
        plano.serie.conta,
        plano.serie.tipo,
        plano.serie.total,
        plano.serie.solicitacao,
        plano.serie.criadoEm,
      ],
    )
  for (const [cedente, ultimo] of plano.ultimos)
    await c.query('UPDATE core.cedente SET ultimo_nosso_numero = $2 WHERE id = $1', [
      cedente,
      ultimo,
    ])
  for (const { boleto, nossoNumero, registro, evento, envio } of plano.boletos) {
    await c.query(
      `INSERT INTO core.boleto (id, parceiro_id, conta_id, cedente_id, tipo, serie_id, parcela_numero,
         pagador_id, pagador, descricao, valor_original_centavos, juros_pb_mes, multa_pb, desconto_pb,
         desconto_ate, situacao, protesto, negativacao, negociado, versao_registro, link_id, emitido_por,
         sessao_emissao, solicitacao_id, data_emissao, emitido_em, pago_em, valor_pago_centavos,
         baixa_efetiva_id, motivo_recusa, atualizado_em)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9::jsonb, $10, $11, $12, $13, $14, $15::date, $16, $17,
         $18, $19, $20, $21, $22, $23, $24, $25::date, $26::timestamptz, $27::timestamptz, $28, $29, $30,
         $31::timestamptz)`,
      [
        boleto.id,
        boleto.parceiro,
        boleto.conta,
        boleto.cedente,
        boleto.tipo,
        boleto.serie,
        boleto.parcelaNumero,
        boleto.pagador,
        json(boleto.pagadorFoto),
        boleto.descricao,
        boleto.valorOriginalCentavos,
        boleto.jurosPbMes,
        boleto.multaPb,
        boleto.descontoPb,
        boleto.descontoAte,
        boleto.situacao,
        boleto.protesto,
        boleto.negativacao,
        boleto.negociado,
        boleto.versaoRegistro,
        boleto.link,
        boleto.emitidoPor,
        boleto.sessaoEmissao,
        boleto.solicitacao,
        boleto.dataEmissao,
        boleto.emitidoEm,
        boleto.pagoEm,
        boleto.valorPagoCentavos,
        boleto.baixaEfetiva,
        boleto.motivoRecusa,
        boleto.atualizadoEm,
      ],
    )
    await c.query(
      `INSERT INTO core.nosso_numero (cedente_id, numero, parceiro_id, boleto_id, criado_em)
       VALUES ($1, $2, $3, $4, $5::timestamptz)`,
      [
        nossoNumero.cedente,
        nossoNumero.numero,
        nossoNumero.parceiro,
        nossoNumero.boleto,
        nossoNumero.criadoEm,
      ],
    )
    await c.query(
      `INSERT INTO core.boleto_registro (boleto_id, versao, parceiro_id, cedente_id, nosso_numero,
         valor_centavos, vencimento, linha_digitavel, codigo_barras, motivo, instrucao_id, criado_em)
       VALUES ($1, $2, $3, $4, $5, $6, $7::date, $8, $9, $10, $11, $12::timestamptz)`,
      [
        registro.boleto,
        registro.versao,
        registro.parceiro,
        registro.cedente,
        registro.nossoNumero,
        registro.valorCentavos,
        registro.vencimento,
        registro.linhaDigitavel,
        registro.codigoBarras,
        registro.motivo,
        registro.instrucao,
        registro.criadoEm,
      ],
    )
    await c.query(
      `INSERT INTO core.boleto_evento (boleto_id, parceiro_id, tipo, descricao, dados, ator_tipo,
         ator_id, instrucao_id, quando)
       VALUES ($1, $2, $3, $4, $5::jsonb, $6, $7, $8, $9::timestamptz)`,
      [
        evento.boleto,
        evento.parceiro,
        evento.tipo,
        evento.descricao,
        json(evento.dados),
        evento.atorTipo,
        evento.atorId,
        evento.instrucao,
        evento.quando,
      ],
    )
    await c.query(
      `INSERT INTO core.registro_envio (id, parceiro_id, boleto_id, versao, pedido, situacao, tentativas,
         proxima_tentativa_em, codigo_resposta, motivo, criado_em, respondido_em)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8::timestamptz, $9, $10, $11::timestamptz, $12::timestamptz)`,
      [
        envio.id,
        envio.parceiro,
        envio.boleto,
        envio.versao,
        envio.pedido,
        envio.situacao,
        envio.tentativas,
        envio.proximaTentativaEm,
        envio.codigoResposta,
        envio.motivo,
        envio.criadoEm,
        envio.respondidoEm,
      ],
    )
  }
}

/** Emissão no Postgres: tudo numa transação; o cedente travado dá nossos números sem buraco (TC-19). */
export function emitirEmPostgres(
  escrita: EscritaEmPostgres,
  parceiro: string,
  conta: string,
  entrada: EmitirBoletosCore,
  contexto: Contexto,
) {
  return escrita.escrever(contexto, { conta, ...entrada }, 201, async (c, instante) => {
    const achouConfiguracao = await c.query<{ dados: unknown }>(
      `SELECT dados FROM core.parceiro_configuracao
        WHERE parceiro_id = $1 ORDER BY versao DESC LIMIT 1`,
      [parceiro],
    )
    const linhaConfiguracao = achouConfiguracao.rows[0]
    if (!linhaConfiguracao) throw new ErroCore('parceiro_indisponivel')
    const configuracao = configuracaoParceiroSchema.parse(linhaConfiguracao.dados)

    const achouConta = await c.query<{ situacao: string }>(
      'SELECT situacao FROM core.conta WHERE id = $1 AND parceiro_id = $2',
      [conta, parceiro],
    )
    const linhaConta = achouConta.rows[0]
    if (!linhaConta) throw new ErroCore('conta_inexistente')

    const ids = [...new Set(entrada.boletos.map((item) => item.cedenteId))].toSorted()
    const cedentes = await travarCedentes(c, parceiro, conta, ids)
    const plano = planejarEmissao({
      parceiro,
      conta,
      ator: contexto.ator,
      chave: contexto.chave ?? contexto.requisicao,
      instante,
      hoje: dataContabil(instante),
      banco: configuracao.banco.codigo,
      limiteCentavos: limiteDoBoleto(configuracao),
      situacaoConta: linhaConta.situacao,
      pedido: entrada,
      cedentes,
      pagadorCadastrado:
        entrada.pagador.tipo === 'cadastrado'
          ? await pagadorCadastrado(c, parceiro, conta, entrada.pagador.id)
          : null,
    })
    await gravar(c, plano)
    return {
      corpo: plano.resposta,
      acao: 'cobranca.boletos.emitir',
      depois: plano.resumoParaTrilha,
    }
  })
}
