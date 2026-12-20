import pg from 'pg'
import { repositorioLocal } from './repositorio-arquivo.ts'
import { repositorioPostgres } from './repositorio-postgres.ts'
import type { RepositorioCore } from './repositorio.ts'

/** Pool do core. A URL é segredo: nunca entra em log, erro ou resposta (SDD-00, 6.4). */
export function poolDoCore(url: string, max: number) {
  const pool = new pg.Pool({ connectionString: url, max })
  // Erro numa conexão ociosa não pode derrubar o processo; a próxima consulta reabre.
  pool.on('error', () => undefined)
  return pool
}

export interface OpcoesAmbiente {
  /** Pasta do arquivo `core.json` (padrão: `apps/core/.dados`). */
  pasta?: string
}

/**
 * Escolhe o armazenamento pelo ambiente (SDD-00, 10.2 F5):
 * - `CORE_ARMAZENAMENTO` ausente ou `arquivo`: arquivo, como sempre. Nenhuma variável de banco é lida.
 * - `postgres`: exige `CORE_DATABASE_URL` (papel `core_app`); `CORE_DB_POOL` ajusta o pool (padrão 10).
 *   `CORE_MIGRACAO_DATABASE_URL` (papel dono) só serve à restauração da semente, e só em `demo`.
 */
export function repositorioDoAmbiente(
  env: NodeJS.ProcessEnv = process.env,
  opcoes: OpcoesAmbiente = {},
): RepositorioCore {
  const armazenamento = env.CORE_ARMAZENAMENTO?.trim() || 'arquivo'
  if (armazenamento === 'arquivo') return repositorioLocal(opcoes.pasta)
  if (armazenamento !== 'postgres')
    throw new Error('CORE_ARMAZENAMENTO deve ser "arquivo" ou "postgres".')
  const url = env.CORE_DATABASE_URL
  if (!url) throw new Error('CORE_ARMAZENAMENTO=postgres exige CORE_DATABASE_URL.')
  const max = Number(env.CORE_DB_POOL ?? 10)
  if (!Number.isInteger(max) || max < 1 || max > 100)
    throw new Error('CORE_DB_POOL deve ser um inteiro de 1 a 100.')
  const dono = env.CORE_MIGRACAO_DATABASE_URL
  const demo = (env.CORE_AMBIENTE ?? 'demo') === 'demo'
  return repositorioPostgres(poolDoCore(url, max), {
    administracao: dono && demo ? poolDoCore(dono, 1) : undefined,
  })
}
