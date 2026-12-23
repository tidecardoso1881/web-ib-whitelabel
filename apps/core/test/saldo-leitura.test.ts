import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import pg from 'pg'
import { afterAll, afterEach, beforeAll, describe, expect, test } from 'vitest'
import { suiteJornadaSaldo } from '../src/jornada-saldo-extrato.ts'
import { dadosDaJornada, estadoDaJornada } from '../src/jornada-transferencia.ts'
import { podeLer, saldoNoFimDoDia } from '../src/leitura-conta.ts'
import { aplicarMigracoes } from '../src/migracoes.ts'
import { repositorioLocal } from '../src/repositorio-arquivo.ts'
import { repositorioPostgres } from '../src/repositorio-postgres.ts'
import type { Contexto } from '../src/repositorio.ts'

// Frente B, parte 1 (B-1 e B-2): a mesma jornada de saldo roda contra o arquivo e contra o Postgres
// descartável de `CORE_TESTE_DATABASE_URL` (nunca o banco do ambiente). Sem a variável os [PG] pulam;
// no CI a falta dela reprova, porque teste pulado não é aprovação.

const url = process.env.CORE_TESTE_DATABASE_URL
const preparo: Contexto = {
  ator: 'sistema:teste',
  requisicao: 'preparo-saldo',
  rota: 'admin.semente.restaurar',
}

const pastas: string[] = []
afterEach(async () => {
  for (const pasta of pastas.splice(0)) await rm(pasta, { recursive: true, force: true })
})

describe('saldo lido pelo Master · arquivo', () => {
  suiteJornadaSaldo({
    iniciar: async (agora) => {
      const pasta = await mkdtemp(join(tmpdir(), 'core-saldo-'))
      pastas.push(pasta)
      await writeFile(join(pasta, 'core.json'), JSON.stringify(estadoDaJornada(agora())))
      return repositorioLocal(pasta, { agora })
    },
  })
})

test.runIf(!url && process.env.CI)('[PG] o CI precisa de CORE_TESTE_DATABASE_URL (saldo)', () => {
  throw new Error('CORE_TESTE_DATABASE_URL ausente no CI: a jornada de saldo [PG] não rodou.')
})

describe.skipIf(!url)('[PG] saldo lido pelo Master · Postgres', () => {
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

  suiteJornadaSaldo({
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

test('a regra de leitura é uma só: o cliente só lê como Master vinculado e fora da abertura', () => {
  const ativa = { situacao: 'ativa' }
  const emAbertura = { situacao: 'em_abertura' }
  const cliente = (ator?: string) => ({ retaguarda: false, ...(ator && { ator }) })
  expect(podeLer(ativa, ['vinculo:a'], cliente('vinculo:a'))).toBe(true)
  expect(podeLer(ativa, ['vinculo:a'], cliente('vinculo:b'))).toBe(false)
  expect(podeLer(ativa, ['vinculo:a'], cliente())).toBe(false)
  expect(podeLer(ativa, [], cliente('vinculo:a'))).toBe(false)
  expect(podeLer(emAbertura, ['vinculo:a'], cliente('vinculo:a'))).toBe(false)
  expect(podeLer(emAbertura, [], { retaguarda: true })).toBe(true)
  // O arquivo guarda do mais novo para o mais antigo; a soma não depende da ordem.
  const lancamentos = [
    { data: '2026-12-05', valor: -30 },
    { data: '2026-12-01', valor: 100 },
  ]
  expect(saldoNoFimDoDia(lancamentos, '2026-11-30')).toBe(0)
  expect(saldoNoFimDoDia(lancamentos, '2026-12-04')).toBe(100)
  expect(saldoNoFimDoDia(lancamentos, '2026-12-05')).toBe(70)
  expect(saldoNoFimDoDia(lancamentos, '2026-12-31')).toBe(70)
})
