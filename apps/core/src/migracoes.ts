import { createHash } from 'node:crypto'
import { readdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import pg from 'pg'

// Executor próprio de migrações (SDD-00, 3.2 e 10.2 F2). Cada arquivo de `apps/core/migracoes/`
// roda uma vez, numa transação, e deixa uma linha em `core.migracao_aplicada`. Rodar de novo não faz nada.
// Quem roda é o papel dono das tabelas (`core_migracao`), nunca `core_app` (P3).

export const PASTA_MIGRACOES = join(import.meta.dirname, '../migracoes')

/** Chave da trava consultiva: dois executores ao mesmo tempo esperam um ao outro. */
const TRAVA = 69_001

export interface Migracao {
  nome: string
  sql: string
  /** SHA-256 do SQL com quebras de linha normalizadas (LF), igual em qualquer sistema. */
  resumo: string
}

export const resumoDoSql = (sql: string) =>
  createHash('sha256').update(sql.replaceAll('\r\n', '\n'), 'utf8').digest('hex')

export async function lerMigracoes(pasta = PASTA_MIGRACOES): Promise<Migracao[]> {
  const nomes = (await readdir(pasta)).filter((nome) => /^\d{4}_[a-z0-9_]+\.sql$/.test(nome)).sort()
  return Promise.all(
    nomes.map(async (arquivo) => {
      const sql = await readFile(join(pasta, arquivo), 'utf8')
      return { nome: arquivo.slice(0, -4), sql, resumo: resumoDoSql(sql) }
    }),
  )
}

/** Aplica o que falta, em ordem. Devolve os nomes aplicados agora (vazio na segunda execução). */
export async function aplicarMigracoes(pool: pg.Pool, pasta = PASTA_MIGRACOES): Promise<string[]> {
  const migracoes = await lerMigracoes(pasta)
  const cliente = await pool.connect()
  const aplicadas: string[] = []
  try {
    await cliente.query('SELECT pg_advisory_lock($1)', [TRAVA])
    try {
      for (const migracao of migracoes) {
        const existe = await cliente.query<{ existe: boolean }>(
          'SELECT to_regclass($1) IS NOT NULL AS existe',
          ['core.migracao_aplicada'],
        )
        const anterior = existe.rows[0]?.existe
          ? await cliente.query<{ resumo: string }>(
              'SELECT resumo FROM core.migracao_aplicada WHERE nome = $1',
              [migracao.nome],
            )
          : { rows: [] as { resumo: string }[] }
        if (anterior.rows[0]) {
          // Arquivo já aplicado e depois editado: nunca se muda migração publicada.
          if (anterior.rows[0].resumo !== migracao.resumo)
            throw new Error('Migração ' + migracao.nome + ' foi alterada depois de aplicada.')
          continue
        }
        await cliente.query('BEGIN')
        try {
          await cliente.query(migracao.sql)
          await cliente.query('INSERT INTO core.migracao_aplicada (nome, resumo) VALUES ($1, $2)', [
            migracao.nome,
            migracao.resumo,
          ])
          await cliente.query('COMMIT')
        } catch (erro) {
          await cliente.query('ROLLBACK')
          throw erro
        }
        aplicadas.push(migracao.nome)
      }
    } finally {
      await cliente.query('SELECT pg_advisory_unlock($1)', [TRAVA])
    }
  } finally {
    cliente.release()
  }
  return aplicadas
}

/**
 * `node apps/core/src/migracoes.ts`: aplica as migrações no banco de `CORE_MIGRACAO_DATABASE_URL`
 * (papel dono). A URL é segredo: nunca é impressa.
 */
async function executar() {
  const url = process.env.CORE_MIGRACAO_DATABASE_URL
  if (!url) throw new Error('Defina CORE_MIGRACAO_DATABASE_URL (papel dono das tabelas).')
  const pool = new pg.Pool({ connectionString: url, max: 1 })
  try {
    const aplicadas = await aplicarMigracoes(pool)
    process.stdout.write(
      aplicadas.length
        ? 'Migrações aplicadas: ' + aplicadas.join(', ') + '\n'
        : 'Nada a aplicar.\n',
    )
  } finally {
    await pool.end()
  }
}

if (import.meta.main)
  executar().catch((erro: unknown) => {
    process.stderr.write('Falha na migração: ' + (erro instanceof Error ? erro.message : '') + '\n')
    process.exitCode = 1
  })
