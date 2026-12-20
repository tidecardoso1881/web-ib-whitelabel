import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import pg from 'pg'
import { afterAll, afterEach, beforeAll, describe, expect, test } from 'vitest'
import { ErroCore } from './erro.ts'
import { aplicarMigracoes, lerMigracoes, PASTA_MIGRACOES, resumoDoSql } from './migracoes.ts'
import { repositorioLocal } from './repositorio-arquivo.ts'
import { repositorioPostgres } from './repositorio-postgres.ts'
import { suiteRepositorio, type FabricaRepositorio } from './repositorio-suite.ts'
import type { Contexto } from './repositorio.ts'

// A mesma suíte (`repositorio-suite.ts`) roda contra o arquivo e contra o Postgres (SDD-00, 10.2 F2).
// Os testes [PG] usam o banco descartável de `CORE_TESTE_DATABASE_URL` (nunca o Supabase). Sem a
// variável eles pulam; no CI (`CI=true`) a falta da variável reprova (teste pulado não é aprovação).

const url = process.env.CORE_TESTE_DATABASE_URL
const preparo: Contexto = {
  ator: 'sistema:teste',
  requisicao: 'preparo',
  rota: 'admin.semente.restaurar',
}

const pastas: string[] = []
afterEach(async () => {
  for (const pasta of pastas.splice(0)) await rm(pasta, { recursive: true, force: true })
})

describe('repositório em arquivo', () => {
  const fabrica: FabricaRepositorio = async ({ agora, ganchos }) => {
    const pasta = await mkdtemp(join(tmpdir(), 'core-repositorio-'))
    pastas.push(pasta)
    const repo = repositorioLocal(pasta, { agora: () => agora, ganchos })
    await repo.restaurar(preparo)
    return repo
  }
  suiteRepositorio(fabrica)
})

test.runIf(!url && process.env.CI)(
  '[PG] o CI precisa de CORE_TESTE_DATABASE_URL (teste pulado não conta como aprovação)',
  () => {
    throw new Error('CORE_TESTE_DATABASE_URL ausente no CI: os testes [PG] não rodaram.')
  },
)

describe.skipIf(!url)('[PG] repositório em Postgres', () => {
  let dono: pg.Pool
  let app: pg.Pool

  beforeAll(() => {
    // `dono` migra e limpa (como `core_migracao`); `app` age como `core_app`, sem BYPASSRLS nem DELETE.
    dono = new pg.Pool({ connectionString: url, max: 4 })
    app = new pg.Pool({ connectionString: url, max: 10, options: '-c role=core_app' })
  })
  afterAll(async () => {
    await app.end()
    await dono.end()
  })

  test('migração 0001: roda uma vez e a segunda execução não faz nada', async () => {
    await dono.query('DROP SCHEMA IF EXISTS core CASCADE')
    expect(await aplicarMigracoes(dono)).toEqual(['0001_fundacao'])
    expect(await aplicarMigracoes(dono)).toEqual([])
    const [migracao] = await lerMigracoes()
    expect(migracao?.nome).toBe('0001_fundacao')
    const aplicadas = await dono.query('SELECT nome, resumo FROM core.migracao_aplicada')
    expect(aplicadas.rows).toEqual([{ nome: '0001_fundacao', resumo: migracao?.resumo }])
    // O papel do core precisa poder usar o esquema (o teste seguinte já age como ele).
    await dono.query('GRANT core_app TO CURRENT_USER').catch(() => undefined)
  })

  test('migração publicada e depois editada é recusada', async () => {
    const pasta = await mkdtemp(join(tmpdir(), 'core-migracoes-'))
    pastas.push(pasta)
    const [original] = await lerMigracoes(PASTA_MIGRACOES)
    await writeFile(join(pasta, '0001_fundacao.sql'), original!.sql + '\n-- editada\n')
    expect(resumoDoSql(original!.sql)).toBe(original!.resumo)
    await expect(aplicarMigracoes(dono, pasta)).rejects.toThrow('foi alterada')
  })

  const fabrica: FabricaRepositorio = async ({ agora, ganchos }) => {
    const repo = repositorioPostgres(app, { agora: () => agora, ganchos, administracao: dono })
    await repo.restaurar(preparo)
    return repo
  }
  suiteRepositorio(fabrica)

  const agora = new Date('2026-12-20T15:00:00Z')
  const ctx = (chave: string): Contexto => ({
    ator: 'operador:ana',
    requisicao: 'req-pg',
    rota: 'teste.escrita',
    chave,
  })
  const TABELAS = [
    'parceiro',
    'parceiro_configuracao',
    'conta',
    'operacao',
    'lancamento',
    'idempotencia',
    'trilha',
    'trilha_selo',
    'migracao_aplicada',
    'boleto_simulado',
  ]

  test('R-07 e R-08: saldo e versão batem com os lançamentos, e tudo soma zero', async () => {
    const repo = await fabrica({ agora })
    const demo = repo.doParceiro('demo')
    const { id } = (
      await demo.transferir(
        { origem: 'atlas', destino: 'nova-rota', valorCentavos: 700, descricao: 'Teste' },
        ctx('r-1'),
      )
    ).corpo
    await demo.ajustar(
      { conta: 'atelie-verde', tipo: 'credito', valorCentavos: 900, motivo: 'Teste' },
      ctx('r-2'),
    )
    await demo.compensar('nova-rota-000102-0', ctx('r-3'))
    await demo.estornar({ operacao: id, motivo: 'Teste' }, ctx('r-4'))
    const contas = await dono.query(
      `SELECT c.id FROM core.conta c WHERE
         c.saldo_centavos <> COALESCE((SELECT sum(valor_centavos) FROM core.lancamento WHERE conta_id = c.id), 0)
         OR c.versao <> (SELECT count(*) FROM core.lancamento WHERE conta_id = c.id)`,
    )
    expect(contas.rows).toEqual([])
    const operacoes = await dono.query(
      'SELECT operacao_id FROM core.lancamento GROUP BY operacao_id HAVING sum(valor_centavos) <> 0',
    )
    expect(operacoes.rows).toEqual([])
    const parceiros = await dono.query(
      'SELECT parceiro_id FROM core.conta GROUP BY parceiro_id HAVING sum(saldo_centavos) <> 0',
    )
    expect(parceiros.rows).toEqual([])
  })

  test('T-12: core_app não apaga, não atualiza lançamento e só mexe nas colunas permitidas', async () => {
    for (const tabela of TABELAS)
      await expect(app.query(`DELETE FROM core.${tabela}`), tabela).rejects.toMatchObject({
        code: '42501',
      })
    await expect(app.query('TRUNCATE core.trilha')).rejects.toMatchObject({ code: '42501' })
    await expect(
      app.query('UPDATE core.lancamento SET descricao = descricao'),
    ).rejects.toMatchObject({ code: '42501' })
    await expect(app.query('UPDATE core.conta SET titular = titular')).rejects.toMatchObject({
      code: '42501',
    })
    await expect(
      app.query("INSERT INTO core.migracao_aplicada (nome, resumo) VALUES ('x', 'y')"),
    ).rejects.toMatchObject({ code: '42501' })
    await expect(
      app.query(
        'UPDATE core.conta SET saldo_centavos = saldo_centavos, versao = versao WHERE false',
      ),
    ).resolves.toBeDefined()
  })

  test('T-12: RLS ligado em toda tabela; sem política ninguém lê, com a política core_app lê', async () => {
    const semRls = await dono.query(
      `SELECT c.relname FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
       WHERE n.nspname = 'core' AND c.relkind = 'r' AND NOT c.relrowsecurity`,
    )
    expect(semRls.rows).toEqual([])
    const repo = await fabrica({ agora })
    await repo.saude()
    expect((await app.query('SELECT count(*)::int AS n FROM core.parceiro')).rows[0]).toEqual({
      n: 1,
    })
    const cliente = await dono.connect()
    try {
      await cliente.query('BEGIN')
      await cliente.query('CREATE ROLE core_teste_sem_politica NOLOGIN')
      await cliente.query('GRANT USAGE ON SCHEMA core TO core_teste_sem_politica')
      await cliente.query('GRANT SELECT ON core.parceiro TO core_teste_sem_politica')
      await cliente.query('SET LOCAL ROLE core_teste_sem_politica')
      const lido = await cliente.query('SELECT count(*)::int AS n FROM core.parceiro')
      expect(lido.rows[0]).toEqual({ n: 0 })
    } finally {
      await cliente.query('ROLLBACK')
      cliente.release()
    }
  })

  test('T-07: bigint acima do inteiro seguro vira defeito, nunca número arredondado', async () => {
    const repo = await fabrica({ agora })
    await dono.query("UPDATE core.conta SET saldo_centavos = 9007199254740993 WHERE id = 'atlas'")
    const erro = await repo
      .doParceiro('demo')
      .conta('atlas')
      .catch((falha: unknown) => falha)
    expect(erro).toBeInstanceOf(Error)
    expect(erro).not.toBeInstanceOf(ErroCore)
  })

  test('T-31: conta travada por mais de 2 s dá tente_novamente', async () => {
    const repo = await fabrica({ agora })
    const trava = await dono.connect()
    try {
      await trava.query("BEGIN; SELECT 1 FROM core.conta WHERE id = 'atlas' FOR UPDATE")
      const inicio = Date.now()
      const erro = await repo
        .doParceiro('demo')
        .transferir(
          { origem: 'atlas', destino: 'nova-rota', valorCentavos: 100, descricao: 'Trava' },
          ctx('t-31'),
        )
        .catch((falha: unknown) => falha)
      expect(erro).toMatchObject({ erro: 'tente_novamente', status: 503 })
      expect(Date.now() - inicio).toBeGreaterThanOrEqual(1500)
    } finally {
      await trava.query('ROLLBACK')
      trava.release()
    }
  }, 20_000)

  test('T-32: duas gravações na mesma versão da conta falham pela unicidade', async () => {
    await fabrica({ agora })
    await expect(
      dono.query(
        `INSERT INTO core.lancamento (id, parceiro_id, operacao_id, conta_id, valor_centavos,
           saldo_apos_centavos, versao_conta, canal, tipo, contraparte, descricao, data_contabil)
         VALUES ('duplicado', 'demo', 'atlas-abertura-op', 'atlas', 1, 1, 1, 'Crédito', 't', 'c', 'd', '2026-12-20')`,
      ),
    ).rejects.toMatchObject({ code: '23505' })
    await expect(
      dono.query("UPDATE core.conta SET saldo_centavos = -1 WHERE id = 'atlas'"),
    ).rejects.toMatchObject({ code: '23514' })
  })

  test('restaurar sem a conexão do dono responde nao_encontrado', async () => {
    const repo = repositorioPostgres(app)
    await expect(repo.restaurar(preparo)).rejects.toMatchObject({ erro: 'nao_encontrado' })
  })
})
