/**
 * Postgres descartável dos testes [PG]: só `CORE_TESTE_DATABASE_URL` é lida (nunca a URL do Core
 * nem a do Supabase). Sem a variável os testes pulam, mas no CI (`CI=true`) a falta reprova:
 * teste pulado ou só escrito não conta como aprovação.
 */
export function urlDoBancoDeTeste(env: NodeJS.ProcessEnv = process.env): string | undefined {
  const url = env.CORE_TESTE_DATABASE_URL?.trim()
  if (url) return url
  if (env.CI) {
    throw new Error(
      'CORE_TESTE_DATABASE_URL ausente no CI: os testes [PG] não podem pular. ' +
        'Configure o Postgres descartável do CI.',
    )
  }
  return undefined
}
