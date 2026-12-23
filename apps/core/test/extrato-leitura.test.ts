import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import pg from 'pg'
import { afterAll, afterEach, beforeAll, describe, expect, test } from 'vitest'
import { suiteJornadaExtrato } from '../src/jornada-saldo-extrato.ts'
import { dadosDaJornada, estadoDaJornada } from '../src/jornada-transferencia.ts'
import {
  lancamentosLidos,
  paginaDoExtratoEmMemoria,
  padraoDeBusca,
  periodoDoExtrato,
} from '../src/leitura-conta.ts'
import { aplicarMigracoes } from '../src/migracoes.ts'
import { repositorioLocal } from '../src/repositorio-arquivo.ts'
import { repositorioPostgres } from '../src/repositorio-postgres.ts'
import type { Contexto } from '../src/repositorio.ts'

// Frente B, parte 2 (B-3 e B-4): a mesma jornada de extrato e lançamento roda contra o arquivo e
// contra o Postgres descartável de `CORE_TESTE_DATABASE_URL` (nunca o banco do ambiente). Sem a
// variável os [PG] pulam; no CI a falta dela reprova, porque teste pulado não é aprovação.

const url = process.env.CORE_TESTE_DATABASE_URL
const preparo: Contexto = {
  ator: 'sistema:teste',
  requisicao: 'preparo-extrato',
  rota: 'admin.semente.restaurar',
}

const pastas: string[] = []
afterEach(async () => {
  for (const pasta of pastas.splice(0)) await rm(pasta, { recursive: true, force: true })
})

describe('extrato e lançamento lidos pelo Master · arquivo', () => {
  suiteJornadaExtrato({
    iniciar: async (agora) => {
      const pasta = await mkdtemp(join(tmpdir(), 'core-extrato-'))
      pastas.push(pasta)
      await writeFile(join(pasta, 'core.json'), JSON.stringify(estadoDaJornada(agora())))
      return repositorioLocal(pasta, { agora })
    },
  })
})

test.runIf(!url && process.env.CI)('[PG] o CI precisa de CORE_TESTE_DATABASE_URL (extrato)', () => {
  throw new Error('CORE_TESTE_DATABASE_URL ausente no CI: a jornada de extrato [PG] não rodou.')
})

describe.skipIf(!url)('[PG] extrato e lançamento lidos pelo Master · Postgres', () => {
  let dono: pg.Pool
  let app: pg.Pool
  beforeAll(async () => {
    dono = new pg.Pool({ connectionString: url, max: 4 })
    app = new pg.Pool({ connectionString: url, max: 10, options: '-c role=core_app' })
    await aplicarMigracoes(dono)
    await dono.query('GRANT core_app TO CURRENT_USER').catch(() => undefined)
  })
  afterAll(async () => {
    await app.end()
    await dono.end()
  })

  suiteJornadaExtrato({
    iniciar: async (agora) => {
      const repo = repositorioPostgres(app, { agora, administracao: dono })
      await repo.restaurar(preparo)
      const dados = dadosDaJornada(agora())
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
    },
  })
})

describe('regras puras do extrato', () => {
  test('período: padrão de 30 dias, só uma ponta e limite de 366 dias com as duas pontas', () => {
    expect(periodoDoExtrato(undefined, undefined, '2026-12-22')).toEqual({
      de: '2026-11-23',
      ate: '2026-12-22',
    })
    expect(periodoDoExtrato('2026-12-01', undefined, '2026-12-22')).toEqual({
      de: '2026-12-01',
      ate: '2026-12-22',
    })
    expect(periodoDoExtrato(undefined, '2026-03-01', '2026-12-22')).toEqual({
      de: '2026-01-31',
      ate: '2026-03-01',
    })
    expect(periodoDoExtrato('2025-12-22', undefined, '2026-12-22').de).toBe('2025-12-22')
    expect(() => periodoDoExtrato('2025-12-21', undefined, '2026-12-22')).toThrow()
    // `de` depois de hoje, sem `ate`: período invertido.
    expect(() => periodoDoExtrato('2027-01-01', undefined, '2026-12-22')).toThrow()
  })

  test('busca: % e _ do cliente são texto, não curinga', () => {
    expect(padraoDeBusca('50%_a\\b')).toBe('%50\\%\\_a\\\\b%')
  })

  test('arquivo antigo sem saldoApos ganha os campos do extrato a partir do saldo da conta', () => {
    const base = {
      conta: 'c1',
      canal: 'TEF' as const,
      tipo: 'TEF recebida',
      contraparte: 'X',
      descricao: 'd',
      status: 'efetivado' as const,
    }
    const antigos = [
      { ...base, id: 'l2', data: '2026-12-05', valor: -30 },
      { ...base, id: 'l1', data: '2026-12-01', valor: 100 },
    ]
    const lidos = lancamentosLidos(antigos, 70)
    expect(lidos.map((l) => [l.versao, l.lancamento.saldoApos, l.lancamento.dataContabil])).toEqual(
      [
        [2, 70, '2026-12-05'],
        [1, 100, '2026-12-01'],
      ],
    )
    const pagina = paginaDoExtratoEmMemoria(
      lidos,
      { de: '2026-12-02', ate: '2026-12-31' },
      '2026-12-31',
    )
    expect(pagina).toMatchObject({
      total: 1,
      entradas: 0,
      saidas: 30,
      saldoInicial: 100,
      saldoFinal: 70,
    })
  })
})
