import pg from 'pg'
import { afterAll, beforeAll, describe, expect, test } from 'vitest'
import { estadoSchema } from './estado.ts'
import { importarEstado } from './importador.ts'
import { aplicarMigracoes } from './migracoes.ts'

// Testes [PG] da F3 (SDD-00 T-54): usam o banco descartável de `CORE_TESTE_DATABASE_URL`, como os do
// repositório. Sem a variável pulam (o repositório.test.ts já reprova a falta dela no CI).

const url = process.env.CORE_TESTE_DATABASE_URL

const arquivo = () =>
  estadoSchema.parse({
    contas: [
      { id: 'c1', agencia: '0001', numero: '1-1', titular: 'Ana Lima', saldo: 10_000 },
      { id: 'c2', agencia: '0001', numero: '2-2', titular: 'Bruno Reis', saldo: 5_000 },
    ],
    // Mais novo primeiro, sem `operacao` nem `saldoApos`, como o arquivo de antes da F1.
    lancamentos: [
      lanc('l2', 'c1', -2_000, '2026-12-05'),
      lanc('l1', 'c1', 12_000, '2026-12-01'),
      // A soma de c2 (3.000) não bate com o saldo do arquivo (5.000).
      lanc('l3', 'c2', 3_000, '2026-12-02'),
    ],
  })

function lanc(id: string, conta: string, valor: number, data: string) {
  return {
    id,
    conta,
    data,
    canal: 'Pix',
    tipo: valor > 0 ? 'Recebido' : 'Enviado',
    contraparte: 'Fulano',
    descricao: 'Lançamento ' + id,
    valor,
    status: 'efetivado',
  }
}

describe.skipIf(!url)('[PG] importador do core.json (F3)', () => {
  let dono: pg.Pool
  beforeAll(async () => {
    dono = new pg.Pool({ connectionString: url, max: 2 })
    await dono.query('DROP SCHEMA IF EXISTS core CASCADE')
    await aplicarMigracoes(dono)
  })
  afterAll(async () => {
    await dono.end()
  })

  async function importar(avisos: string[]) {
    const c = await dono.connect()
    try {
      return await importarEstado(c, arquivo(), {
        agora: () => new Date('2026-12-20T15:00:00Z'),
        aviso: (mensagem) => avisos.push(mensagem),
      })
    } finally {
      c.release()
    }
  }
  const saldos = async () =>
    (
      await dono.query<{ id: string; saldo: string; versao: string }>(
        'SELECT id, saldo_centavos::text AS saldo, versao::text AS versao FROM core.conta WHERE parceiro_id = $1 ORDER BY id',
        ['demo'],
      )
    ).rows.map((linha) => [linha.id, Number(linha.saldo), Number(linha.versao)])

  test('a: o saldo de cada conta no Postgres é o do arquivo; c: acerta e avisa a que não bate', async () => {
    const avisos: string[] = []
    const resumo = await importar(avisos)
    expect(resumo).toMatchObject({ lancamentos: 3, acertos: 1, jaImportados: 0 })
    expect(await saldos()).toEqual([
      ['c1', 10_000, 2],
      ['c2', 5_000, 2], // lançamento + acerto
      ['interna:demo:abertura', -15_000, 4],
      ['interna:demo:ajustes', 0, 0],
      ['interna:demo:cobranca', 0, 0],
    ])
    expect(avisos).toHaveLength(1)
    expect(avisos[0]).toContain('c2')
    const acerto = await dono.query(
      `SELECT o.tipo, l.conta_id, l.valor_centavos::text AS valor FROM core.operacao o
       JOIN core.lancamento l ON l.operacao_id = o.id WHERE o.id = 'migracao:acerto:c2' ORDER BY l.conta_id`,
    )
    expect(acerto.rows).toEqual([
      { tipo: 'migracao', conta_id: 'c2', valor: '2000' },
      { tipo: 'migracao', conta_id: 'interna:demo:abertura', valor: '-2000' },
    ])
    // R-07 e R-08: saldo é a soma dos lançamentos e cada operação soma zero.
    const incoerentes = await dono.query(
      `SELECT c.id FROM core.conta c
       WHERE c.saldo_centavos <> COALESCE((SELECT sum(valor_centavos) FROM core.lancamento WHERE conta_id = c.id), 0)`,
    )
    expect(incoerentes.rows).toEqual([])
    const desbalanceadas = await dono.query(
      'SELECT operacao_id FROM core.lancamento GROUP BY operacao_id HAVING sum(valor_centavos) <> 0',
    )
    expect(desbalanceadas.rows).toEqual([])
    // O lançamento original mantém id, data e textos, na ordem em que aconteceu.
    const original = await dono.query(
      `SELECT id, to_char(data_contabil, 'YYYY-MM-DD') AS data, descricao, versao_conta::text AS versao,
         saldo_apos_centavos::text AS apos FROM core.lancamento WHERE conta_id = 'c1' ORDER BY versao_conta`,
    )
    expect(original.rows).toEqual([
      { id: 'l1', data: '2026-12-01', descricao: 'Lançamento l1', versao: '1', apos: '12000' },
      { id: 'l2', data: '2026-12-05', descricao: 'Lançamento l2', versao: '2', apos: '10000' },
    ])
  })

  test('b: rodar de novo não duplica nada', async () => {
    const antes = await dono.query('SELECT count(*)::int AS n FROM core.lancamento')
    const avisos: string[] = []
    const resumo = await importar(avisos)
    expect(resumo).toMatchObject({ lancamentos: 0, acertos: 0, jaImportados: 3, contas: 0 })
    expect(avisos).toEqual([])
    expect((await dono.query('SELECT count(*)::int AS n FROM core.lancamento')).rows).toEqual(
      antes.rows,
    )
    expect((await dono.query('SELECT count(*)::int AS n FROM core.operacao')).rows[0]).toEqual({
      n: 4,
    })
    expect(await saldos()).toEqual([
      ['c1', 10_000, 2],
      ['c2', 5_000, 2],
      ['interna:demo:abertura', -15_000, 4],
      ['interna:demo:ajustes', 0, 0],
      ['interna:demo:cobranca', 0, 0],
    ])
  })
})
