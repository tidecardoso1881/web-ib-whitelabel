import { once } from 'node:events'
import { existsSync } from 'node:fs'
import { mkdtemp, readdir, readFile, rm, stat, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import pg from 'pg'
import { afterAll, afterEach, beforeAll, describe, expect, test } from 'vitest'
import { urlDoBancoDeTeste } from './banco-teste.ts'
import { estadoSchema } from './estado.ts'
import {
  EMPRESA_DO_COMETA,
  estadoDaJornadaEmpresa,
  suiteJornadaEmpresa,
} from './jornada-empresa.ts'
import { suiteJornadaConta } from './jornada-conta.ts'
import {
  abrirServidor,
  estadoDaJornada,
  dadosDaJornada,
  suiteJornadaTransferencia,
} from './jornada-transferencia.ts'
import { ErroCore } from './erro.ts'
import { aplicarMigracoes, lerMigracoes, PASTA_MIGRACOES, resumoDoSql } from './migracoes.ts'
import { renomearComRetentativa, repositorioLocal } from './repositorio-arquivo.ts'
import { repositorioPostgres } from './repositorio-postgres.ts'
import { criarServidor } from './servidor.ts'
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

  describe('jornada PJ · transferência interna', () => {
    let pasta: string
    suiteJornadaTransferencia({
      iniciar: async () => {
        pasta = await mkdtemp(join(tmpdir(), 'core-jornada-'))
        pastas.push(pasta)
        await writeFile(
          join(pasta, 'core.json'),
          JSON.stringify(estadoDaJornada(new Date('2026-12-20T15:00:00Z'))),
        )
        return repositorioLocal(pasta)
      },
      reabrir: () => repositorioLocal(pasta),
    })
  })

  describe('jornada PJ · parceiro e empresa', () => {
    let pasta: string
    suiteJornadaEmpresa({
      iniciar: async () => {
        pasta = await mkdtemp(join(tmpdir(), 'core-jornada-empresa-'))
        pastas.push(pasta)
        await writeFile(
          join(pasta, 'core.json'),
          JSON.stringify(estadoDaJornadaEmpresa(new Date('2026-12-20T15:00:00Z'))),
        )
        return repositorioLocal(pasta)
      },
      reabrir: () => repositorioLocal(pasta),
      suspender: async (parceiro) => {
        const arquivo = join(pasta, 'core.json')
        const estado = estadoSchema.parse(JSON.parse(await readFile(arquivo, 'utf8')))
        for (const item of estado.parceiros) if (item.id === parceiro) item.situacao = 'suspenso'
        await writeFile(arquivo, JSON.stringify(estado))
      },
      armazenado: async () => {
        const estado = estadoSchema.parse(
          JSON.parse(await readFile(join(pasta, 'core.json'), 'utf8')),
        )
        return {
          contas: estado.contas.length + estado.internas.length,
          lancamentos: estado.lancamentos.length,
          operacoes: estado.operacoes.length,
          empresas: estado.empresas.length,
          habilitacoes: estado.habilitacoes.length,
          idempotencia: estado.idempotencia.length,
        }
      },
    })
  })

  describe('jornada PJ · conta única e Master', () => {
    let pasta: string
    suiteJornadaConta({
      iniciar: async () => {
        pasta = await mkdtemp(join(tmpdir(), 'core-jornada-conta-'))
        pastas.push(pasta)
        await writeFile(
          join(pasta, 'core.json'),
          JSON.stringify(estadoDaJornada(new Date('2026-12-20T15:00:00Z'))),
        )
        return repositorioLocal(pasta)
      },
      reabrir: () => repositorioLocal(pasta),
      armazenado: async () => {
        const estado = estadoSchema.parse(
          JSON.parse(await readFile(join(pasta, 'core.json'), 'utf8')),
        )
        return {
          contas: estado.contas.length + estado.internas.length,
          lancamentos: estado.lancamentos.length,
          operacoes: estado.operacoes.length,
          pedidos: estado.pedidosAbertura.length,
          vinculos: estado.vinculosMaster.length,
          idempotencia: estado.idempotencia.length,
        }
      },
    })
  })
})

// J-12: o teste [PG] só lê CORE_TESTE_DATABASE_URL e, no CI, a falta dela reprova.
test.runIf(!url && process.env.CI)(
  'J-12 [PG] a jornada precisa de CORE_TESTE_DATABASE_URL no CI (pular não é aprovação)',
  () => {
    throw new Error('CORE_TESTE_DATABASE_URL ausente no CI: a jornada [PG] não rodou.')
  },
)

test('J-12 os testes da jornada não leem a URL do banco do ambiente, só a de teste', async () => {
  const proibida = new RegExp('CORE_' + 'DATABASE_URL')
  for (const nome of [
    'repositorio.test.ts',
    'jornada-transferencia.ts',
    'jornada-empresa.ts',
    'jornada-conta.ts',
  ]) {
    const texto = await readFile(join(import.meta.dirname, nome), 'utf8')
    expect(texto, nome).not.toMatch(proibida)
  }
  const texto = await readFile(join(import.meta.dirname, 'repositorio.test.ts'), 'utf8')
  expect(texto).toContain('process.env.CORE_TESTE_DATABASE_URL')
})

test.runIf(!url && process.env.CI)(
  '[PG] o CI precisa de CORE_TESTE_DATABASE_URL (teste pulado não conta como aprovação)',
  () => {
    urlDoBancoDeTeste() // no CI sem a URL, lança o erro claro e o teste reprova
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

  test('migrações 0001 a 0004 e 0010: rodam uma vez e a segunda execução não faz nada', async () => {
    const esperadas = [
      '0001_fundacao',
      '0002_jornada_empresa',
      '0003_papel_qa_leitura',
      '0004_pedido_abertura_master',
      '0010_cobranca_base',
    ]
    await dono.query('DROP SCHEMA IF EXISTS core CASCADE')
    expect(await aplicarMigracoes(dono)).toEqual(esperadas)
    expect(await aplicarMigracoes(dono)).toEqual([])
    const migracoes = await lerMigracoes()
    expect(migracoes.map((item) => item.nome)).toEqual(esperadas)
    const aplicadas = await dono.query(
      'SELECT nome, resumo FROM core.migracao_aplicada ORDER BY nome',
    )
    expect(aplicadas.rows).toEqual(
      migracoes.map((item) => ({ nome: item.nome, resumo: item.resumo })),
    )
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

  const instante = new Date('2026-12-20T15:00:00Z')
  /** Restaura a semente e grava, como fixture, os parceiros e contas da jornada (só massa fictícia). */
  async function semearJornada() {
    const repo = await fabrica({ agora: instante })
    const dados = dadosDaJornada(instante)
    for (const parceiro of dados.parceiros)
      await dono.query('INSERT INTO core.parceiro (id, nome, situacao) VALUES ($1, $2, $3)', [
        parceiro.id,
        parceiro.nome,
        parceiro.situacao,
      ])
    for (const configuracao of dados.configuracoes)
      await dono.query(
        `INSERT INTO core.parceiro_configuracao (parceiro_id, versao, dados, criado_por, motivo)
         VALUES ($1, $2, $3::jsonb, $4, 'Jornada')`,
        [
          configuracao.parceiro,
          configuracao.versao,
          JSON.stringify(configuracao.dados),
          configuracao.criadoPor,
        ],
      )
    const contas = [
      ...dados.contas.map((conta) => [conta, 'cliente'] as const),
      ...dados.internas.map((conta) => [conta, 'interna'] as const),
    ]
    for (const [conta, natureza] of contas)
      await dono.query(
        `INSERT INTO core.conta (id, parceiro_id, natureza, agencia, numero, titular, situacao,
           saldo_centavos, versao) VALUES ($1, $2, $3, $4, $5, $6, $7, 0, 0)`,
        [
          conta.id,
          conta.parceiro,
          natureza,
          conta.agencia,
          conta.numero,
          conta.titular,
          conta.situacao,
        ],
      )
    return repo
  }

  describe('jornada PJ · transferência interna', () => {
    suiteJornadaTransferencia({
      iniciar: semearJornada,
      // Reiniciar o Core: repositório novo, mesmo banco, sem restaurar a semente.
      reabrir: () => repositorioPostgres(app, { agora: () => instante }),
      pernasNoArmazenamento: async (operacao) =>
        (
          await dono.query<{ conta: string; valor: string }>(
            'SELECT conta_id AS conta, valor_centavos::text AS valor FROM core.lancamento WHERE operacao_id = $1',
            [operacao],
          )
        ).rows.map((linha) => ({ conta: linha.conta, valor: Number(linha.valor) })),
    })
  })

  describe('jornada PJ · parceiro e empresa', () => {
    const contar = async (tabela: string) =>
      Number(
        (await dono.query<{ n: string }>(`SELECT count(*)::text AS n FROM core.${tabela}`)).rows[0]!
          .n,
      )
    suiteJornadaEmpresa({
      iniciar: async () => {
        const repo = await semearJornada()
        // A empresa do Cometa é massa pronta: validada e completa, num parceiro que NÃO foi habilitado.
        const e = EMPRESA_DO_COMETA
        await dono.query(
          `INSERT INTO core.empresa (id, parceiro_id, cnpj, razao_social, responsavel, endereco,
             validacao, validado_por, validado_em, validacao_motivo, criado_por, criado_em)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9::timestamptz, $10, $11, $12::timestamptz)`,
          [
            e.id,
            e.parceiro,
            e.cnpj,
            e.razaoSocial,
            e.responsavel,
            e.endereco,
            e.validacao,
            e.validadoPor,
            e.validadoEm,
            e.validacaoMotivo,
            e.criadoPor,
            e.criadoEm,
          ],
        )
        return repo
      },
      reabrir: () => repositorioPostgres(app, { agora: () => instante }),
      suspender: async (parceiro) => {
        await dono.query(`UPDATE core.parceiro SET situacao = 'suspenso' WHERE id = $1`, [parceiro])
      },
      armazenado: async () => ({
        contas: await contar('conta'),
        lancamentos: await contar('lancamento'),
        operacoes: await contar('operacao'),
        empresas: await contar('empresa'),
        habilitacoes: await contar('parceiro_habilitacao'),
        idempotencia: await contar('idempotencia'),
      }),
    })
  })

  describe('jornada PJ · conta única e Master', () => {
    const contar = async (tabela: string) =>
      Number(
        (await dono.query<{ n: string }>(`SELECT count(*)::text AS n FROM core.${tabela}`)).rows[0]!
          .n,
      )
    suiteJornadaConta({
      iniciar: semearJornada,
      reabrir: () => repositorioPostgres(app, { agora: () => instante }),
      armazenado: async () => ({
        contas: await contar('conta'),
        lancamentos: await contar('lancamento'),
        operacoes: await contar('operacao'),
        pedidos: await contar('pedido_abertura'),
        vinculos: await contar('vinculo_master'),
        idempotencia: await contar('idempotencia'),
      }),
    })

    test('o banco guarda uma conta por pedido, com Master e poderes, e o core_app não apaga nem troca a conta', async () => {
      const repo = await semearJornada()
      const api = await abrirServidor(repo)
      try {
        const chamar = (rota: string, corpo: unknown, k: string, ator = 'operador:qa-pg') =>
          api.chamar({ rota, corpo, chave: k, papel: 'retaguarda', ator })
        await chamar('/admin/parceiros/aurora-teste/habilitacao', { motivo: 'Teste' }, 'pg-1')
        const empresa = (
          await chamar(
            '/admin/empresas',
            {
              cnpj: '11222333000181',
              razaoSocial: 'Padaria Fictícia Ltda',
              responsavel: 'Maria',
              endereco: 'Rua 1',
            },
            'pg-2',
          )
        ).corpo as { id: string }
        await chamar(
          `/admin/empresas/${empresa.id}/verificacao`,
          { resultado: 'validada', motivo: 'Teste' },
          'pg-3',
        )
        const aceita = (await chamar(`/admin/empresas/${empresa.id}/abertura-conta`, {}, 'pg-4'))
          .corpo as { pedido: string }
        const aprovada = (
          await chamar(
            `/admin/pedidos-abertura/${aceita.pedido}/aprovacao`,
            { motivo: 'Teste' },
            'pg-5',
          )
        ).corpo as { conta: { id: string } }
        await chamar(
          `/admin/contas/${aprovada.conta.id}/master`,
          { pessoa: 'vinculo:master-pg', nome: 'Maria' },
          'pg-6',
        )
        const linha = await dono.query<{
          situacao: string
          natureza: string
          saldo: string
          poderes: string[]
        }>(
          `SELECT c.situacao, c.natureza, c.saldo_centavos::text AS saldo, v.poderes
           FROM core.pedido_abertura p
           JOIN core.conta c ON c.id = p.conta_id AND c.parceiro_id = p.parceiro_id
           JOIN core.vinculo_master v ON v.conta_id = c.id
           WHERE p.id = $1`,
          [aceita.pedido],
        )
        expect(linha.rows).toEqual([
          {
            situacao: 'em_abertura',
            natureza: 'cliente',
            saldo: '0',
            poderes: ['consultar', 'movimentar', 'aprovar', 'gerir_acessos'],
          },
        ])
        // Uma segunda conta para o mesmo pedido, ou um segundo pedido da mesma empresa, o banco barra.
        await expect(
          dono.query(
            `INSERT INTO core.pedido_abertura (id, parceiro_id, empresa_id, situacao, solicitado_por, solicitado_em)
             VALUES ('pedido-duplicado', 'aurora-teste', $1, 'solicitado', 'operador:x', now())`,
            [empresa.id],
          ),
        ).rejects.toMatchObject({ code: '23505' })
        // O papel do core não troca o número nem o titular da conta (só saldo, versão e situação).
        await expect(
          app.query(`UPDATE core.conta SET numero = numero WHERE id = $1`, [aprovada.conta.id]),
        ).rejects.toMatchObject({ code: '42501' })
        await expect(
          app.query(`UPDATE core.pedido_abertura SET empresa_id = empresa_id`),
        ).rejects.toMatchObject({ code: '42501' })
        await expect(
          app.query(`UPDATE core.vinculo_master SET poderes = poderes`),
        ).rejects.toMatchObject({ code: '42501' })
      } finally {
        await api.fechar()
      }
    })
  })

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
    'parceiro_habilitacao',
    'empresa',
    'pedido_abertura',
    'vinculo_master',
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

  test('J-11: reiniciar o Core no mesmo Postgres mantém saldo, extrato, razão e chave, sem arquivo', async () => {
    const dados = join(import.meta.dirname, '../.dados')
    const fotoDados = async () => {
      // Outros arquivos de teste criam e apagam `teste-*` aqui; o resto não pode aparecer nem mudar.
      const nomes = await readdir(dados).catch(() => null)
      if (nomes === null) return null
      const itens = nomes.filter((nome) => !nome.startsWith('teste-')).sort()
      return Promise.all(itens.map(async (nome) => [nome, (await stat(join(dados, nome))).mtimeMs]))
    }
    const antesDados = await fotoDados()

    // Sobe um Core completo (pool, repositório e servidor HTTP) e devolve como derrubá-lo.
    async function subir(restaurar: boolean) {
      const pool = new pg.Pool({ connectionString: url, max: 4, options: '-c role=core_app' })
      const repo = repositorioPostgres(pool, {
        agora: () => agora,
        ...(restaurar && { administracao: dono }),
      })
      if (restaurar) await repo.restaurar(preparo)
      const servidor = criarServidor(repo, {
        ambiente: 'demo',
        autenticacao: 'aviso',
        log: () => undefined,
      })
      servidor.listen(0, '127.0.0.1')
      await once(servidor, 'listening')
      const endereco = servidor.address()
      if (!endereco || typeof endereco === 'string') throw new Error('Porta indisponível.')
      const base = `http://127.0.0.1:${endereco.port}/core/v1`
      return {
        base,
        derrubar: async () => {
          servidor.close()
          await once(servidor, 'close')
          await pool.end()
        },
      }
    }
    const chamar = async (
      base: string,
      metodo: string,
      rota: string,
      chave?: string,
      corpo?: unknown,
    ) => {
      const resposta = await fetch(base + rota, {
        method: metodo,
        headers: {
          'Content-Type': 'application/json',
          'X-Parceiro': 'demo',
          'X-Ator': 'operador:ana',
          ...(chave && { 'Idempotency-Key': chave }),
        },
        ...(corpo !== undefined && { body: JSON.stringify(corpo) }),
      })
      return {
        status: resposta.status,
        repetida: resposta.headers.get('Idempotent-Replayed'),
        corpo: (await resposta.json()) as unknown,
      }
    }
    const leitura = async (base: string) => ({
      atlas: await chamar(base, 'GET', '/contas/atlas'),
      novaRota: await chamar(base, 'GET', '/contas/nova-rota'),
      extratoAtlas: await chamar(base, 'GET', '/contas/atlas/lancamentos'),
      extratoNovaRota: await chamar(base, 'GET', '/contas/nova-rota/lancamentos'),
    })
    const razao = async () => ({
      lancamentos: (
        await dono.query(
          `SELECT id, operacao_id, conta_id, valor_centavos::text, saldo_apos_centavos::text,
                  versao_conta, tipo, data_contabil::text
           FROM core.lancamento WHERE parceiro_id = 'demo' ORDER BY conta_id, versao_conta`,
        )
      ).rows,
      operacoes: (
        await dono.query("SELECT count(*)::int AS n FROM core.operacao WHERE parceiro_id = 'demo'")
      ).rows,
      idempotencia: (await dono.query('SELECT count(*)::int AS n FROM core.idempotencia')).rows,
      trilha: (await dono.query('SELECT count(*)::int AS n FROM core.trilha')).rows,
    })

    // Antes do reinício: ajuste e transferência interna (dois lançamentos) pelo HTTP.
    const antes = await subir(true)
    let leituraAntes: Awaited<ReturnType<typeof leitura>>
    try {
      const ajuste = await chamar(antes.base, 'POST', '/admin/ajustes', 'j11-ajuste', {
        conta: 'atlas',
        tipo: 'credito',
        valorCentavos: 100000,
        motivo: 'Crédito fictício QA',
      })
      expect(ajuste.status).toBe(201)
      const transferencia = {
        origem: 'atlas',
        destino: 'nova-rota',
        valorCentavos: 25000,
        descricao: 'Transferência QA',
      }
      const primeira = await chamar(antes.base, 'POST', '/transferencias', 'j11-j07', transferencia)
      expect(primeira.status).toBe(201)
      expect(primeira.repetida).toBeNull()
      leituraAntes = await leitura(antes.base)
      expect(leituraAntes.extratoAtlas.status).toBe(200)
      expect(leituraAntes.extratoAtlas.corpo).toEqual(
        expect.arrayContaining([expect.objectContaining({ valor: -25000 })]),
      )
    } finally {
      await antes.derrubar()
    }
    const razaoAntes = await razao()
    expect(razaoAntes.lancamentos.length).toBeGreaterThanOrEqual(3)

    // Reinício: servidor, repositório e pool novos, no MESMO banco, sem restaurar a semente.
    const depois = await subir(false)
    try {
      expect(await leitura(depois.base)).toEqual(leituraAntes)
      expect(await razao()).toEqual(razaoAntes)
      // A chave de idempotência também sobreviveu: repetir devolve o original, sem lançamento novo.
      const repetida = await chamar(depois.base, 'POST', '/transferencias', 'j11-j07', {
        origem: 'atlas',
        destino: 'nova-rota',
        valorCentavos: 25000,
        descricao: 'Transferência QA',
      })
      expect(repetida.status).toBe(201)
      expect(repetida.repetida).toBe('true')
      expect(await leitura(depois.base)).toEqual(leituraAntes)
      expect((await razao()).lancamentos).toEqual(razaoAntes.lancamentos)
    } finally {
      await depois.derrubar()
    }

    // Sem fallback em arquivo: a pasta `.dados` não foi criada nem alterada.
    expect(await fotoDados()).toEqual(antesDados)
    expect(existsSync(join(dados, 'core.json'))).toBe(false)
  }, 30_000)

  test('restaurar sem a conexão do dono responde nao_encontrado', async () => {
    const repo = repositorioPostgres(app)
    await expect(repo.restaurar(preparo)).rejects.toMatchObject({ erro: 'nao_encontrado' })
  })
})

describe('renomearComRetentativa (EPERM transitório no Windows)', () => {
  const erroCom = (code: string) => Object.assign(new Error(code), { code })

  test('repete com espera crescente de 10 a 50 ms e conclui quando o arquivo é liberado', async () => {
    const esperas: number[] = []
    let chamadas = 0
    await renomearComRetentativa(
      'a',
      'b',
      async () => {
        if (++chamadas <= 4) throw erroCom(['EPERM', 'EBUSY', 'EACCES', 'EPERM'][chamadas - 1]!)
      },
      async (ms) => {
        esperas.push(ms)
      },
    )
    expect(chamadas).toBe(5)
    expect(esperas).toEqual([10, 20, 30, 40])
  })

  test('desiste na quinta tentativa e devolve o erro original', async () => {
    let chamadas = 0
    await expect(
      renomearComRetentativa(
        'a',
        'b',
        async () => {
          chamadas++
          throw erroCom('EPERM')
        },
        async () => {},
      ),
    ).rejects.toMatchObject({ code: 'EPERM' })
    expect(chamadas).toBe(5)
  })

  test('outro erro sobe na primeira tentativa, sem repetir', async () => {
    let chamadas = 0
    await expect(
      renomearComRetentativa(
        'a',
        'b',
        async () => {
          chamadas++
          throw erroCom('ENOENT')
        },
        async () => {},
      ),
    ).rejects.toMatchObject({ code: 'ENOENT' })
    expect(chamadas).toBe(1)
  })
})
