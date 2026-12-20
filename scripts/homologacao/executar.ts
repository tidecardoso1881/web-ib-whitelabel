// Uso (equipe de homologação, nunca o QA):  node scripts/homologacao/executar.ts <migrar|usuarios|seed|reset>
// Lê só variáveis de ambiente; nunca imprime URL nem senha. Detalhes em scripts/homologacao/README.md.
import pg from 'pg'
import {
  exigirOkDeMigracao,
  migrarHomologacao,
  prepararUsuarios,
  restaurarMassaFicticia,
  urlDeHomologacao,
} from '../../apps/core/src/homologacao.ts'

const comando = process.argv[2]
const env = process.env

async function executar() {
  const url = urlDeHomologacao(env, 'HML_DATABASE_URL_MIGRACAO')
  switch (comando) {
    case 'migrar': {
      exigirOkDeMigracao(env)
      const aplicadas = await migrarHomologacao(url)
      console.log(
        aplicadas.length ? 'Migrações aplicadas: ' + aplicadas.join(', ') : 'Nada a aplicar.',
      )
      return
    }
    case 'usuarios': {
      exigirOkDeMigracao(env)
      const { HML_SENHA_CORE_APP: coreApp, HML_SENHA_QA: qa } = env
      if (!coreApp || !qa) throw new Error('Defina HML_SENHA_CORE_APP e HML_SENHA_QA.')
      const pool = new pg.Pool({ connectionString: url, max: 1 })
      try {
        await prepararUsuarios(pool, { coreApp, qa })
      } finally {
        await pool.end()
      }
      console.log('Usuários prontos: core_app (Core) e hml_qa_leitura (QA, só leitura).')
      return
    }
    case 'seed':
    case 'reset':
      exigirOkDeMigracao(env)
      await restaurarMassaFicticia(url)
      console.log('Massa fictícia inicial gravada.')
      return
    default:
      throw new Error('Comando desconhecido. Use: migrar, usuarios, seed ou reset.')
  }
}

executar().catch((erro: unknown) => {
  console.error('Falhou: ' + (erro instanceof Error ? erro.message : 'erro desconhecido'))
  process.exitCode = 1
})
