// Confere o acesso do QA ao banco de homologação: lê as tabelas do Core e NÃO consegue escrever.
// Variável: HML_QA_DATABASE_URL (a mesma que o QA recebe). Nunca imprime a URL.
import pg from 'pg'

const url = process.env.HML_QA_DATABASE_URL
if (!url || !url.includes('onmhpviisbriudadxnwd')) {
  console.error('Defina HML_QA_DATABASE_URL do projeto de homologação.')
  process.exit(1)
}
const pool = new pg.Pool({ connectionString: url, max: 1 })
let falhou = ''
try {
  const tabelas = await pool.query(
    "select table_name from information_schema.tables where table_schema = 'core' order by 1",
  )
  if (tabelas.rowCount === 0) falhou = 'o QA não enxerga nenhuma tabela do schema core'
  else {
    const primeira = tabelas.rows[0].table_name
    const leitura = await pool.query('select count(*)::int as n from core."' + primeira + '"')
    console.log(
      'Leitura ok: ' +
        tabelas.rowCount +
        ' tabelas visíveis; ' +
        primeira +
        ' tem ' +
        leitura.rows[0].n +
        ' linhas.',
    )
    try {
      await pool.query('create table core.teste_escrita_qa (id int)')
      await pool.query('drop table core.teste_escrita_qa')
      falhou = 'o QA conseguiu criar tabela (deveria ser só leitura)'
    } catch {
      console.log('Escrita recusada, como esperado (QA só leitura).')
    }
  }
} catch (erro) {
  falhou =
    'não foi possível ler como QA: ' +
    (erro instanceof Error ? erro.message.replace(/postgres(ql)?:\/\/\S+/g, '***') : 'erro')
} finally {
  await pool.end()
}
if (falhou) {
  console.error('Verificação do QA falhou: ' + falhou)
  process.exit(1)
}
