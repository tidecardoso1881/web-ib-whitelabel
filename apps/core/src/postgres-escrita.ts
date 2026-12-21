import { randomUUID } from 'node:crypto'
import type pg from 'pg'
import type { LancamentoCore } from '@ib/contratos/core-contas'
import type { ConfiguracaoParceiroVersao } from '@ib/contratos/core-fundacao'
import type { Empresa, Habilitacao, PedidoAbertura, VinculoMaster } from './empresa.ts'
import type { ContaArquivo, Estado, OperacaoArquivo } from './estado.ts'
import type { EntradaTrilha } from './trilha.ts'

// Gravação das linhas do esquema `core` (migração 0001_fundacao). Só o que o repositório Postgres
// e o carregador da semente precisam; nenhuma regra de negócio mora aqui (P1).

export type Cliente = pg.PoolClient

/** `vinculo:ana` vira (`vinculo`, `ana`). O que não segue a lista única de 4.1 entra como `publico`. */
export function dividirAtor(ator: string) {
  const achou = /^(vinculo|pessoa|operador|publico|sistema):(.+)$/.exec(ator)
  return achou ? { tipo: achou[1]!, id: achou[2]! } : { tipo: 'publico', id: ator }
}

export const juntarAtor = (tipo: string, id: string) => tipo + ':' + id

/** JSON para coluna `jsonb`: `null` do JavaScript vira o JSON `null`, não o nulo do SQL. */
export const json = (valor: unknown) => JSON.stringify(valor ?? null)

export async function inserirOperacao(c: Cliente, operacao: OperacaoArquivo) {
  const ator = dividirAtor(operacao.ator)
  await c.query(
    `INSERT INTO core.operacao (id, parceiro_id, tipo, modulo, estorno_de, pedido, ator_tipo, ator_id,
       canal, requisicao_id, data_contabil, efetivada_em)
     VALUES ($1, $2, $3, $4, $5, $6::jsonb, $7, $8, $9, $10, $11::date, $12::timestamptz)`,
    [
      operacao.id,
      operacao.parceiro,
      operacao.tipo,
      operacao.modulo,
      operacao.estornoDe,
      json(operacao.pedido),
      ator.tipo,
      ator.id,
      operacao.canal,
      operacao.requisicao,
      operacao.dataContabil,
      operacao.efetivadaEm,
    ],
  )
}

export async function inserirLancamento(
  c: Cliente,
  parceiro: string,
  lancamento: LancamentoCore,
  versaoConta: number,
  efetivadoEm: string,
) {
  await c.query(
    `INSERT INTO core.lancamento (id, parceiro_id, operacao_id, conta_id, valor_centavos,
       saldo_apos_centavos, versao_conta, canal, tipo, contraparte, descricao, origem_modulo, origem_id,
       data_contabil, efetivado_em)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14::date, $15::timestamptz)`,
    [
      lancamento.id,
      parceiro,
      lancamento.operacao,
      lancamento.conta,
      lancamento.valor,
      lancamento.saldoApos,
      versaoConta,
      lancamento.canal,
      lancamento.tipo,
      lancamento.contraparte,
      lancamento.descricao,
      lancamento.origem?.modulo ?? null,
      lancamento.origem?.id ?? null,
      lancamento.dataContabil,
      efetivadoEm,
    ],
  )
}

export async function inserirConfiguracao(
  c: Cliente,
  configuracao: ConfiguracaoParceiroVersao,
  motivo: string,
) {
  await c.query(
    `INSERT INTO core.parceiro_configuracao (parceiro_id, versao, dados, criado_em, criado_por, motivo)
     VALUES ($1, $2, $3::jsonb, $4::timestamptz, $5, $6)`,
    [
      configuracao.parceiro,
      configuracao.versao,
      json(configuracao.dados),
      configuracao.criadoEm,
      configuracao.criadoPor,
      motivo,
    ],
  )
}

export async function inserirHabilitacao(c: Cliente, habilitacao: Habilitacao) {
  await c.query(
    `INSERT INTO core.parceiro_habilitacao (parceiro_id, habilitado_por, habilitado_em, motivo)
     VALUES ($1, $2, $3::timestamptz, $4)`,
    [habilitacao.parceiro, habilitacao.habilitadoPor, habilitacao.habilitadoEm, habilitacao.motivo],
  )
}

export async function inserirEmpresa(c: Cliente, empresa: Empresa) {
  await c.query(
    `INSERT INTO core.empresa (id, parceiro_id, cnpj, razao_social, responsavel, endereco, validacao,
       criado_por, criado_em)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9::timestamptz)`,
    [
      empresa.id,
      empresa.parceiro,
      empresa.cnpj,
      empresa.razaoSocial,
      empresa.responsavel,
      empresa.endereco,
      empresa.validacao,
      empresa.criadoPor,
      empresa.criadoEm,
    ],
  )
}

/** Só as colunas que a empresa pode mudar depois de criada (o `core_app` não tem UPDATE nas outras). */
export async function atualizarEmpresa(c: Cliente, empresa: Empresa) {
  await c.query(
    `UPDATE core.empresa SET responsavel = $3, endereco = $4, validacao = $5, validado_por = $6,
       validado_em = $7::timestamptz, validacao_motivo = $8, abertura_aceita_por = $9,
       abertura_aceita_em = $10::timestamptz
     WHERE id = $1 AND parceiro_id = $2`,
    [
      empresa.id,
      empresa.parceiro,
      empresa.responsavel,
      empresa.endereco,
      empresa.validacao,
      empresa.validadoPor,
      empresa.validadoEm,
      empresa.validacaoMotivo,
      empresa.aberturaAceitaPor,
      empresa.aberturaAceitaEm,
    ],
  )
}

/** Conta de cliente nascida da aprovação do pedido (P136): saldo zero, sem lançamento, em abertura. */
export async function inserirConta(c: Cliente, conta: ContaArquivo, instante: Date) {
  await c.query(
    `INSERT INTO core.conta (id, parceiro_id, natureza, agencia, numero, titular, situacao,
       saldo_centavos, versao, criado_em)
     VALUES ($1, $2, 'cliente', $3, $4, $5, $6, $7, $8, $9::timestamptz)`,
    [
      conta.id,
      conta.parceiro,
      conta.agencia,
      conta.numero,
      conta.titular,
      conta.situacao,
      conta.saldo,
      conta.versao,
      instante.toISOString(),
    ],
  )
}

export async function inserirPedido(c: Cliente, pedido: PedidoAbertura) {
  await c.query(
    `INSERT INTO core.pedido_abertura (id, parceiro_id, empresa_id, situacao, solicitado_por,
       solicitado_em, aprovado_por, aprovado_em, conta_id, liberado_por, liberado_em)
     VALUES ($1, $2, $3, $4, $5, $6::timestamptz, $7, $8::timestamptz, $9, $10, $11::timestamptz)`,
    [
      pedido.id,
      pedido.parceiro,
      pedido.empresa,
      pedido.situacao,
      pedido.solicitadoPor,
      pedido.solicitadoEm,
      pedido.aprovadoPor,
      pedido.aprovadoEm,
      pedido.conta,
      pedido.liberadoPor,
      pedido.liberadoEm,
    ],
  )
}

/** Só as colunas que o pedido muda depois de criado (o `core_app` não tem UPDATE nas outras). */
export async function atualizarPedido(c: Cliente, pedido: PedidoAbertura) {
  await c.query(
    `UPDATE core.pedido_abertura SET situacao = $3, aprovado_por = $4, aprovado_em = $5::timestamptz,
       conta_id = $6, liberado_por = $7, liberado_em = $8::timestamptz
     WHERE id = $1 AND parceiro_id = $2`,
    [
      pedido.id,
      pedido.parceiro,
      pedido.situacao,
      pedido.aprovadoPor,
      pedido.aprovadoEm,
      pedido.conta,
      pedido.liberadoPor,
      pedido.liberadoEm,
    ],
  )
}

export async function inserirVinculoMaster(c: Cliente, vinculo: VinculoMaster) {
  await c.query(
    `INSERT INTO core.vinculo_master (id, parceiro_id, conta_id, pessoa, nome, perfil, poderes,
       vinculado_por, vinculado_em)
     VALUES ($1, $2, $3, $4, $5, $6, $7::text[], $8, $9::timestamptz)`,
    [
      vinculo.id,
      vinculo.parceiro,
      vinculo.conta,
      vinculo.pessoa,
      vinculo.nome,
      vinculo.perfil,
      vinculo.poderes,
      vinculo.vinculadoPor,
      vinculo.vinculadoEm,
    ],
  )
}

/** Alvo da linha de trilha (9): a operação, quando há; senão o parceiro; senão a plataforma. */
function alvoDe(entrada: EntradaTrilha) {
  if (entrada.operacao) return { tipo: 'operacao', id: entrada.operacao }
  if (entrada.parceiro) return { tipo: 'parceiro', id: entrada.parceiro }
  return { tipo: 'plataforma', id: 'core' }
}

export async function inserirTrilha(c: Cliente, entrada: EntradaTrilha, instante: Date) {
  const ator = dividirAtor(entrada.ator)
  const alvo = alvoDe(entrada)
  await c.query(
    `INSERT INTO core.trilha (id, parceiro_id, ator_tipo, ator_id, acao, alvo_tipo, alvo_id, antes, depois,
       motivo, canal, requisicao_id, quando)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8::jsonb, $9::jsonb, $10, $11, $12, $13::timestamptz)`,
    [
      randomUUID(),
      entrada.parceiro,
      ator.tipo,
      ator.id,
      entrada.acao,
      alvo.tipo,
      alvo.id,
      entrada.antes == null ? null : json(entrada.antes),
      entrada.depois == null ? null : json(entrada.depois),
      entrada.motivo ?? null,
      entrada.canal ?? null,
      entrada.requisicao,
      instante.toISOString(),
    ],
  )
}

/**
 * Ordem em que os lançamentos de uma conta aconteceram, lida do encadeamento dos saldos
 * (`saldoApos - valor` é o saldo de antes). O arquivo guarda a lista sem a ordem cronológica.
 */
export function ordemCronologica(lancamentos: readonly LancamentoCore[]): LancamentoCore[] {
  const restantes = [...lancamentos]
  const ordem: LancamentoCore[] = []
  let saldo = 0
  while (restantes.length) {
    const indice = restantes.findIndex((item) => (item.saldoApos ?? NaN) - item.valor === saldo)
    if (indice < 0) throw new Error('Lançamentos da conta não encadeiam: ' + restantes[0]!.conta)
    const [proximo] = restantes.splice(indice, 1)
    ordem.push(proximo!)
    saldo = proximo!.saldoApos!
  }
  return ordem
}

/**
 * Grava um estado completo (a semente) em tabelas vazias: parceiros, configurações, contas, operações,
 * lançamentos e boletos. A idempotência e a trilha do estado não são levadas (a semente não as tem).
 */
export async function gravarEstado(c: Cliente, estado: Estado, instante: Date) {
  const quando = instante.toISOString()
  for (const parceiro of estado.parceiros)
    await c.query(
      'INSERT INTO core.parceiro (id, nome, situacao, criado_em) VALUES ($1, $2, $3, $4::timestamptz)',
      [parceiro.id, parceiro.nome, parceiro.situacao, quando],
    )
  for (const configuracao of estado.configuracoes)
    await inserirConfiguracao(c, configuracao, 'Semente')
  const contas: [ContaArquivo, 'cliente' | 'interna'][] = [
    ...estado.contas.map((conta): [ContaArquivo, 'cliente'] => [conta, 'cliente']),
    ...estado.internas.map((conta): [ContaArquivo, 'interna'] => [conta, 'interna']),
  ]
  for (const [conta, natureza] of contas)
    await c.query(
      `INSERT INTO core.conta (id, parceiro_id, natureza, agencia, numero, titular, situacao,
         saldo_centavos, versao, criado_em)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10::timestamptz)`,
      [
        conta.id,
        conta.parceiro,
        natureza,
        conta.agencia,
        conta.numero,
        conta.titular,
        conta.situacao,
        conta.saldo,
        conta.versao,
        quando,
      ],
    )
  const operacoes = [...estado.operacoes].sort(
    (a, b) => Number(a.estornoDe !== null) - Number(b.estornoDe !== null),
  )
  for (const operacao of operacoes) await inserirOperacao(c, operacao)
  for (const [conta] of contas) {
    const doConta = estado.lancamentos.filter((item) => item.conta === conta.id)
    const ordenados = ordemCronologica(doConta)
    for (const [indice, lancamento] of ordenados.entries()) {
      const operacao = estado.operacoes.find((item) => item.id === lancamento.operacao)
      await inserirLancamento(
        c,
        conta.parceiro,
        lancamento,
        indice + 1,
        operacao?.efetivadaEm ?? quando,
      )
    }
  }
  for (const boleto of estado.boletos) {
    const conta = estado.contas.find((item) => item.id === boleto.conta)
    if (!conta) throw new Error('Boleto de conta ausente: ' + boleto.id)
    await c.query(
      `INSERT INTO core.boleto_simulado (id, parceiro_id, conta_id, nosso_numero, pagador,
         valor_centavos, vencimento, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7::date, $8)`,
      [
        boleto.id,
        conta.parceiro,
        boleto.conta,
        boleto.nossoNumero,
        boleto.pagador,
        boleto.valorCentavos,
        boleto.vencimento,
        boleto.status,
      ],
    )
  }
}
