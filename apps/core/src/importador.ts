import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import pg from 'pg'
import type { LancamentoCore } from '@ib/contratos/core-contas'
import {
  completar,
  estadoSchema,
  idInterna,
  type ContaArquivo,
  type Estado,
  type OperacaoArquivo,
} from './estado.ts'
import {
  inserirConfiguracao,
  inserirLancamento,
  inserirOperacao,
  inserirTrilha,
  ordemCronologica,
  type Cliente,
} from './postgres-escrita.ts'

// F3 do SDD-00 (10.2): importador único do `core.json` para o Postgres. Cada lançamento do arquivo vira
// uma operação `migracao` com o lançamento original (mesmo id, data e textos) e a contrapartida em
// `interna:<parceiro>:abertura` (D-12), então R-07 e R-08 valem sem inventar ligação entre lançamentos
// antigos. A chave de idempotência é o id do lançamento. Se a soma dos lançamentos de uma conta não bate
// com o saldo do arquivo, grava uma operação `migracao` de acerto e avisa no log.
//
// Roda com o papel dono (`CORE_MIGRACAO_DATABASE_URL`). Nunca imprime a URL.

export const ATOR_IMPORTADOR = 'sistema:importador'
const REQUISICAO = 'importador-f3'

export interface ResumoImportacao {
  contas: number
  lancamentos: number
  jaImportados: number
  acertos: number
  boletos: number
}

export interface OpcoesImportacao {
  agora?: () => Date
  /** Aviso de operador (acertos, saldo da abertura). Padrão: stderr. */
  aviso?: (mensagem: string) => void
}

interface Corrente {
  conta: ContaArquivo
  saldo: number
  versao: number
  nova: boolean
}

const idOperacao = (lancamento: string) => 'migracao:' + lancamento
const idContrapartida = (lancamento: string) => 'migracao:' + lancamento + ':contra'
const idAcerto = (conta: string) => 'migracao:acerto:' + conta

/** Ordem em que os lançamentos aconteceram: pelo encadeamento dos saldos; sem ele, o arquivo (mais novo primeiro) invertido. */
function ordenar(lancamentos: LancamentoCore[]): LancamentoCore[] {
  if (lancamentos.every((item) => item.saldoApos !== undefined)) {
    try {
      return ordemCronologica(lancamentos)
    } catch {
      // cai no critério abaixo
    }
  }
  return lancamentos
    .toReversed()
    .map((item, indice) => ({ item, indice }))
    .sort((a, b) => a.item.data.localeCompare(b.item.data) || a.indice - b.indice)
    .map(({ item }) => item)
}

export async function importarEstado(
  c: Cliente,
  bruto: Estado,
  opcoes: OpcoesImportacao = {},
): Promise<ResumoImportacao> {
  const agora = (opcoes.agora ?? (() => new Date()))()
  const aviso = opcoes.aviso ?? ((mensagem) => void process.stderr.write(mensagem + '\n'))
  const estado = completar(bruto)
  const resumo: ResumoImportacao = {
    contas: 0,
    lancamentos: 0,
    jaImportados: 0,
    acertos: 0,
    boletos: 0,
  }

  await c.query('BEGIN')
  try {
    for (const parceiro of estado.parceiros) {
      await c.query(
        `INSERT INTO core.parceiro (id, nome, situacao, criado_em)
         VALUES ($1, $2, $3, $4::timestamptz) ON CONFLICT (id) DO NOTHING`,
        [parceiro.id, parceiro.nome, parceiro.situacao, agora.toISOString()],
      )
      const existentes = await c.query<{ versao: number }>(
        'SELECT versao FROM core.parceiro_configuracao WHERE parceiro_id = $1',
        [parceiro.id],
      )
      const tem = new Set(existentes.rows.map((linha) => linha.versao))
      for (const configuracao of estado.configuracoes.filter(
        (item) => item.parceiro === parceiro.id,
      ))
        if (!tem.has(configuracao.versao)) await inserirConfiguracao(c, configuracao, 'Importação')

      const abertura = idInterna(parceiro.id, 'abertura')
      const contas: [ContaArquivo, 'cliente' | 'interna'][] = [
        ...estado.contas
          .filter((item) => item.parceiro === parceiro.id)
          .map((conta): [ContaArquivo, 'cliente'] => [conta, 'cliente']),
        ...estado.internas
          .filter((item) => item.parceiro === parceiro.id)
          .map((conta): [ContaArquivo, 'interna'] => [conta, 'interna']),
      ]
      const correntes = new Map<string, Corrente>()
      for (const [conta, natureza] of contas) {
        const criada = await c.query(
          `INSERT INTO core.conta (id, parceiro_id, natureza, agencia, numero, titular, situacao,
             saldo_centavos, versao, criado_em)
           VALUES ($1, $2, $3, $4, $5, $6, $7, 0, 0, $8::timestamptz) ON CONFLICT (id) DO NOTHING`,
          [
            conta.id,
            conta.parceiro,
            natureza,
            conta.agencia,
            conta.numero,
            conta.titular,
            conta.situacao,
            agora.toISOString(),
          ],
        )
        const atual = await c.query<{ saldo: string; versao: string }>(
          'SELECT saldo_centavos::text AS saldo, versao::text AS versao FROM core.conta WHERE id = $1 AND parceiro_id = $2 FOR UPDATE',
          [conta.id, parceiro.id],
        )
        if (!atual.rows[0]) throw new Error('Conta de outro parceiro com o mesmo id: ' + conta.id)
        correntes.set(conta.id, {
          conta,
          saldo: Number(atual.rows[0].saldo),
          versao: Number(atual.rows[0].versao),
          nova: criada.rowCount === 1,
        })
        if (criada.rowCount === 1) resumo.contas++
      }
      const contraConta = correntes.get(abertura)
      if (!contraConta) throw new Error('Conta interna ausente: ' + abertura)

      const jaTem = async (tabela: 'lancamento' | 'operacao', id: string) =>
        (await c.query(`SELECT 1 FROM core.${tabela} WHERE id = $1`, [id])).rowCount === 1

      /** Grava uma operação `migracao` de duas pernas: a conta e a contrapartida na abertura. */
      async function gravar(
        corrente: Corrente,
        operacao: string,
        lancamento: LancamentoCore,
        idContra: string,
        efetivadaEm: string,
        pedido: unknown,
      ) {
        const dataContabil = lancamento.dataContabil ?? lancamento.data
        const registro: OperacaoArquivo = {
          id: operacao,
          tipo: 'migracao',
          estornoDe: null,
          dataContabil,
          efetivadaEm,
          parceiro: parceiro.id,
          modulo: 'migracao',
          ator: ATOR_IMPORTADOR,
          canal: null,
          requisicao: REQUISICAO,
          pedido,
        }
        await inserirOperacao(c, registro)
        corrente.saldo += lancamento.valor
        corrente.versao += 1
        await inserirLancamento(
          c,
          parceiro.id,
          { ...lancamento, operacao, dataContabil, saldoApos: corrente.saldo },
          corrente.versao,
          efetivadaEm,
        )
        contraConta!.saldo -= lancamento.valor
        contraConta!.versao += 1
        await inserirLancamento(
          c,
          parceiro.id,
          {
            id: idContra,
            conta: abertura,
            data: lancamento.data,
            canal: lancamento.canal,
            tipo: lancamento.tipo,
            contraparte: corrente.conta.titular,
            descricao: lancamento.descricao,
            valor: -lancamento.valor,
            status: 'efetivado',
            operacao,
            saldoApos: contraConta!.saldo,
            dataContabil,
          },
          contraConta!.versao,
          efetivadaEm,
        )
      }

      for (const [conta] of contas) {
        if (conta.id === abertura) continue
        const corrente = correntes.get(conta.id)!
        const doConta = estado.lancamentos.filter((item) => item.conta === conta.id)
        let novos = 0
        for (const lancamento of ordenar(doConta)) {
          if (await jaTem('lancamento', lancamento.id)) {
            resumo.jaImportados++
            continue
          }
          const original = estado.operacoes.find((item) => item.id === lancamento.operacao)
          await gravar(
            corrente,
            idOperacao(lancamento.id),
            lancamento,
            idContrapartida(lancamento.id),
            original?.efetivadaEm ?? lancamento.data + 'T12:00:00.000Z',
            { origem: 'core.json', lancamento: lancamento.id },
          )
          novos++
        }
        resumo.lancamentos += novos
        // Só conta aberta agora pode ser acertada: numa conta que já vive no Postgres o saldo muda.
        if (!corrente.nova) continue
        const diferenca = conta.saldo - corrente.saldo
        if (diferenca === 0 || (await jaTem('operacao', idAcerto(conta.id)))) continue
        aviso(
          `Importador: a soma dos lançamentos da conta ${conta.id} (${corrente.saldo}) não bate com o saldo do arquivo (${conta.saldo}); gravando acerto de ${diferenca} centavos.`,
        )
        await gravar(
          corrente,
          idAcerto(conta.id),
          {
            id: idAcerto(conta.id) + ':lancamento',
            conta: conta.id,
            data: agora.toISOString().slice(0, 10),
            canal: 'Crédito',
            tipo: 'Acerto de migração',
            contraparte: 'Sinergia',
            descricao: 'Acerto de saldo na migração',
            valor: diferenca,
            status: 'efetivado',
          },
          idAcerto(conta.id) + ':contra',
          agora.toISOString(),
          { origem: 'core.json', acerto: conta.id, saldoArquivo: conta.saldo },
        )
        resumo.acertos++
      }
      if (contraConta.nova && contraConta.conta.saldo !== contraConta.saldo)
        aviso(
          `Importador: o saldo da conta ${abertura} no arquivo (${contraConta.conta.saldo}) difere do que fecha a soma zero do parceiro (${contraConta.saldo}); mantido o que fecha a soma.`,
        )
      for (const corrente of correntes.values()) {
        await c.query(
          'UPDATE core.conta SET saldo_centavos = $3, versao = $4 WHERE id = $1 AND parceiro_id = $2',
          [corrente.conta.id, parceiro.id, corrente.saldo, corrente.versao],
        )
      }
    }

    for (const boleto of estado.boletos) {
      const conta = estado.contas.find((item) => item.id === boleto.conta)
      if (!conta) throw new Error('Boleto de conta ausente: ' + boleto.id)
      const criado = await c.query(
        `INSERT INTO core.boleto_simulado (id, parceiro_id, conta_id, nosso_numero, pagador,
           valor_centavos, vencimento, status)
         VALUES ($1, $2, $3, $4, $5, $6, $7::date, $8) ON CONFLICT (id) DO NOTHING`,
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
      resumo.boletos += criado.rowCount ?? 0
    }

    await inserirTrilha(
      c,
      {
        parceiro: null,
        acao: 'migracao.importar',
        ator: ATOR_IMPORTADOR,
        canal: null,
        requisicao: REQUISICAO,
        depois: resumo,
      },
      agora,
    )
    await c.query('COMMIT')
  } catch (erro) {
    await c.query('ROLLBACK')
    throw erro
  }
  return resumo
}

export async function importarArquivo(
  pool: pg.Pool,
  caminho: string,
  opcoes: OpcoesImportacao = {},
): Promise<ResumoImportacao> {
  const estado = estadoSchema.parse(JSON.parse(await readFile(caminho, 'utf8')))
  const c = await pool.connect()
  try {
    return await importarEstado(c, estado, opcoes)
  } finally {
    c.release()
  }
}

/**
 * `node apps/core/src/importador.ts [caminho do core.json]`: importa para o banco de
 * `CORE_MIGRACAO_DATABASE_URL` (papel dono; segredo, nunca impresso). Padrão: `apps/core/.dados/core.json`.
 */
async function executar() {
  const url = process.env.CORE_MIGRACAO_DATABASE_URL
  if (!url) throw new Error('Defina CORE_MIGRACAO_DATABASE_URL (papel dono das tabelas).')
  const caminho = process.argv[2] ?? join(import.meta.dirname, '../.dados/core.json')
  const pool = new pg.Pool({ connectionString: url, max: 1 })
  try {
    const resumo = await importarArquivo(pool, caminho)
    process.stdout.write('Importação concluída: ' + JSON.stringify(resumo) + '\n')
  } finally {
    await pool.end()
  }
}

if (import.meta.main)
  executar().catch((erro: unknown) => {
    process.stderr.write(
      'Falha na importação: ' + (erro instanceof Error ? erro.message : '') + '\n',
    )
    process.exitCode = 1
  })
