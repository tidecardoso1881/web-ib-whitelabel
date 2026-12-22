// Confere a conexão que o Core usa (papel core_app): conecta, lê o schema core e mostra a causa se falhar.
// Variável: HML_DATABASE_URL (a mesma do CORE_DATABASE_URL no Render). Nunca imprime a URL nem a senha.
import pg from 'pg'

const url = process.env.HML_DATABASE_URL
if (!url || !url.includes('onmhpviisbriudadxnwd')) {
  console.error('Defina HML_DATABASE_URL do projeto de homologação.')
  process.exit(1)
}
const limpar = (texto) =>
  String(texto)
    .split(url)
    .join('***')
    .replace(/postgres(ql)?:\/\/\S+/g, '***')
const pool = new pg.Pool({ connectionString: url, max: 1 })
let falhou = ''
try {
  const quem = await pool.query('select current_user as usuario')
  console.log('Conectou como: ' + quem.rows[0].usuario)
  const tabelas = await pool.query(
    "select count(*)::int as n from information_schema.tables where table_schema = 'core'",
  )
  console.log('Tabelas do schema core visíveis: ' + tabelas.rows[0].n)
  if (tabelas.rows[0].n === 0)
    falhou = 'o papel do Core não enxerga o schema core (falta permissão)'
} catch (erro) {
  const e = erro instanceof Error ? erro : new Error('erro')
  falhou = 'código ' + (e.code ?? '?') + ': ' + limpar(e.message)
} finally {
  await pool.end().catch(() => undefined)
}
if (falhou) {
  console.error('Conexão do Core falhou: ' + falhou)
  process.exit(1)
}
