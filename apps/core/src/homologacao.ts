import pg from 'pg'
import { aplicarMigracoes } from './migracoes.ts'
import { repositorioPostgres } from './repositorio-postgres.ts'

// Ambiente de homologação (cartão P145). Tudo aqui é para a equipe de homologação, nunca para o QA.
// Nenhuma URL ou senha é impressa nem guardada: elas só chegam por variável de ambiente.

/** Referência do projeto Supabase sinergia-ib-hml. Trava contra rodar no banco errado. */
export const REFERENCIA_HML = 'onmhpviisbriudadxnwd'
export const CONFIRMACAO_HML = 'sinergia-ib-hml'

export const PAPEL_QA = 'hml_qa_leitura'

/** Lê a URL do banco de homologação e recusa qualquer outro banco. Nunca devolve a URL no erro. */
export function urlDeHomologacao(env: NodeJS.ProcessEnv, nome: string): string {
  const url = env[nome]?.trim()
  if (!url) throw new Error('Defina ' + nome + ' (segredo da homologação).')
  if (env.HML_CONFIRMA !== CONFIRMACAO_HML)
    throw new Error('Defina HML_CONFIRMA=' + CONFIRMACAO_HML + ' para confirmar o ambiente.')
  if (!url.includes(REFERENCIA_HML))
    throw new Error(nome + ' não aponta para o projeto de homologação. Nada foi feito.')
  return url
}

/** Migrações só com o ok do Tide, registrado como HML_OK_MIGRACAO=sim (ambiente protegido do GitHub). */
export function exigirOkDeMigracao(env: NodeJS.ProcessEnv) {
  if (env.HML_OK_MIGRACAO !== 'sim')
    throw new Error('Sem o ok do Tide (HML_OK_MIGRACAO=sim): nada foi alterado no banco.')
}

/** Tabelas (schemas public e core) sem segurança de linha ligada. Vazio é o esperado. */
export async function tabelasSemRls(consulta: Pick<pg.Pool, 'query'>): Promise<string[]> {
  const { rows } = await consulta.query<{ tabela: string }>(
    `SELECT n.nspname || '.' || c.relname AS tabela
       FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
      WHERE n.nspname IN ('public', 'core') AND c.relkind IN ('r', 'p') AND NOT c.relrowsecurity
      ORDER BY 1`,
  )
  return rows.map((linha) => linha.tabela)
}

/**
 * Liga o login do `core_app` (o Core) e do papel do QA, só leitura. Roda como dono, depois das migrações:
 * o papel, os privilégios e as políticas do QA nascem na migração 0003 (versionada), não aqui.
 */
export async function prepararUsuarios(
  dono: Pick<pg.Pool, 'query'>,
  senhas: { coreApp: string; qa: string },
  papelQa = PAPEL_QA,
) {
  if (senhas.coreApp.length < 16 || senhas.qa.length < 16)
    throw new Error('As senhas precisam ter ao menos 16 caracteres.')
  const qa = pg.escapeIdentifier(papelQa)
  await dono.query('ALTER ROLE core_app LOGIN PASSWORD ' + pg.escapeLiteral(senhas.coreApp))
  await dono.query(`ALTER ROLE ${qa} LOGIN PASSWORD ${pg.escapeLiteral(senhas.qa)}`)
}

/** Volta o banco à massa fictícia inicial (a mesma semente da demonstração). Exige migrações aplicadas. */
export async function restaurarMassaFicticia(url: string) {
  const dono = new pg.Pool({ connectionString: url, max: 2 })
  dono.on('error', () => undefined)
  try {
    const pronto = await dono.query<{ ok: boolean }>(
      `SELECT to_regclass('core.parceiro') IS NOT NULL AS ok`,
    )
    if (!pronto.rows[0]?.ok) throw new Error('Banco sem as migrações aplicadas. Rode migrar antes.')
    await repositorioPostgres(dono, { administracao: dono }).restaurar({
      ator: 'sistema:homologacao',
      requisicao: 'homologacao-' + Date.now(),
      rota: 'admin.semente.restaurar',
    })
  } finally {
    await dono.end()
  }
}

/** Aplica as migrações versionadas no banco de homologação (só com o ok). */
export async function migrarHomologacao(url: string) {
  const dono = new pg.Pool({ connectionString: url, max: 1 })
  dono.on('error', () => undefined)
  try {
    return await aplicarMigracoes(dono)
  } finally {
    await dono.end()
  }
}
