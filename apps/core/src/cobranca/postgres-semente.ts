import type { Cliente } from '../postgres-escrita.ts'
import type { EstadoCobranca } from './estado.ts'

// Grava a cobrança da semente no Postgres, na restauração (`admin.semente.restaurar`, só `demo`).
// Roda depois de `gravarEstado` (contas e parceiros já existem) e com o papel dono: o `core_app` não
// apaga nada (P4), por isso a limpeza (`TRUNCATE`) também é do dono. Os feriados não entram aqui: são
// dado de plataforma, carregado pela migração, e a restauração não os apaga.

const json = (valor: unknown) => JSON.stringify(valor ?? null)

/** Ordem das chaves estrangeiras: cedente e grupo, pagador, série, boleto, nosso número, registro, resto. */
export async function gravarCobranca(c: Cliente, cobranca: EstadoCobranca) {
  for (const item of cobranca.cedentes)
    await c.query(
      `INSERT INTO core.cedente (id, parceiro_id, conta_id, nome, documento, codigo_cedente,
         ultimo_nosso_numero, situacao, criado_por, criado_em)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10::timestamptz)`,
      [
        item.id,
        item.parceiro,
        item.conta,
        item.nome,
        item.documento,
        item.codigoCedente,
        item.ultimoNossoNumero,
        item.situacao,
        item.criadoPor,
        item.criadoEm,
      ],
    )
  for (const item of cobranca.grupos)
    await c.query(
      `INSERT INTO core.grupo_pagadores (conta_id, nome, parceiro_id, criado_por, criado_em)
       VALUES ($1, $2, $3, $4, $5::timestamptz)`,
      [item.conta, item.nome, item.parceiro, item.criadoPor, item.criadoEm],
    )
  for (const item of cobranca.pagadores)
    await c.query(
      `INSERT INTO core.pagador (id, parceiro_id, conta_id, criado_em)
       VALUES ($1, $2, $3, $4::timestamptz)`,
      [item.id, item.parceiro, item.conta, item.criadoEm],
    )
  for (const item of cobranca.pagadorVersoes)
    await c.query(
      `INSERT INTO core.pagador_versao (pagador_id, versao, parceiro_id, conta_id, nome, documento,
         email, telefone, cep, endereco, grupo, ator_id, criado_em)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13::timestamptz)`,
      [
        item.pagador,
        item.versao,
        item.parceiro,
        item.conta,
        item.nome,
        item.documento,
        item.email,
        item.telefone,
        item.cep,
        item.endereco,
        item.grupo,
        item.ator,
        item.criadoEm,
      ],
    )
  for (const item of cobranca.series)
    await c.query(
      `INSERT INTO core.serie_boletos (id, parceiro_id, conta_id, tipo, total, solicitacao_id, criado_em)
       VALUES ($1, $2, $3, $4, $5, $6, $7::timestamptz)`,
      [item.id, item.parceiro, item.conta, item.tipo, item.total, item.solicitacao, item.criadoEm],
    )
  for (const item of cobranca.boletos)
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
        item.id,
        item.parceiro,
        item.conta,
        item.cedente,
        item.tipo,
        item.serie,
        item.parcelaNumero,
        item.pagador,
        json(item.pagadorFoto),
        item.descricao,
        item.valorOriginalCentavos,
        item.jurosPbMes,
        item.multaPb,
        item.descontoPb,
        item.descontoAte,
        item.situacao,
        item.protesto,
        item.negativacao,
        item.negociado,
        item.versaoRegistro,
        item.link,
        item.emitidoPor,
        item.sessaoEmissao,
        item.solicitacao,
        item.dataEmissao,
        item.emitidoEm,
        item.pagoEm,
        item.valorPagoCentavos,
        item.baixaEfetiva,
        item.motivoRecusa,
        item.atualizadoEm,
      ],
    )
  for (const item of cobranca.nossosNumeros)
    await c.query(
      `INSERT INTO core.nosso_numero (cedente_id, numero, parceiro_id, boleto_id, criado_em)
       VALUES ($1, $2, $3, $4, $5::timestamptz)`,
      [item.cedente, item.numero, item.parceiro, item.boleto, item.criadoEm],
    )
  for (const item of cobranca.registros)
    await c.query(
      `INSERT INTO core.boleto_registro (boleto_id, versao, parceiro_id, cedente_id, nosso_numero,
         valor_centavos, vencimento, linha_digitavel, codigo_barras, motivo, instrucao_id, criado_em)
       VALUES ($1, $2, $3, $4, $5, $6, $7::date, $8, $9, $10, $11, $12::timestamptz)`,
      [
        item.boleto,
        item.versao,
        item.parceiro,
        item.cedente,
        item.nossoNumero,
        item.valorCentavos,
        item.vencimento,
        item.linhaDigitavel,
        item.codigoBarras,
        item.motivo,
        item.instrucao,
        item.criadoEm,
      ],
    )
  // O `seq` é do banco (identidade): a ordem do histórico é a do estado.
  for (const item of cobranca.eventos.toSorted((a, b) => a.seq - b.seq))
    await c.query(
      `INSERT INTO core.boleto_evento (boleto_id, parceiro_id, tipo, descricao, dados, ator_tipo,
         ator_id, instrucao_id, quando)
       VALUES ($1, $2, $3, $4, $5::jsonb, $6, $7, $8, $9::timestamptz)`,
      [
        item.boleto,
        item.parceiro,
        item.tipo,
        item.descricao,
        item.dados === null ? null : json(item.dados),
        item.atorTipo,
        item.atorId,
        item.instrucao,
        item.quando,
      ],
    )
  for (const item of cobranca.envios)
    await c.query(
      `INSERT INTO core.registro_envio (id, parceiro_id, boleto_id, versao, pedido, situacao, tentativas,
         proxima_tentativa_em, codigo_resposta, motivo, criado_em, respondido_em)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8::timestamptz, $9, $10, $11::timestamptz, $12::timestamptz)`,
      [
        item.id,
        item.parceiro,
        item.boleto,
        item.versao,
        item.pedido,
        item.situacao,
        item.tentativas,
        item.proximaTentativaEm,
        item.codigoResposta,
        item.motivo,
        item.criadoEm,
        item.respondidoEm,
      ],
    )
}
