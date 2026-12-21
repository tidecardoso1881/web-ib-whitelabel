// Smoke test do Core publicado. Variáveis: HML_CORE_URL, HML_CORE_TOKEN_BFF. Nunca imprime o token.
const base = process.env.HML_CORE_URL?.replace(/\/$/, '')
const token = process.env.HML_CORE_TOKEN_BFF
if (!base || !token) {
  console.error('Defina HML_CORE_URL e HML_CORE_TOKEN_BFF.')
  process.exit(1)
}

const pedir = (caminho, cabecalhos = {}) =>
  fetch(base + caminho, { headers: cabecalhos, signal: AbortSignal.timeout(45_000) })

// Esperas em segundos: a hospedagem gratuita pode estar dormindo e leva até um minuto para acordar.
const esperas = [0, 15, 30, 60]
let falhou = 'o Core não respondeu'
for (const espera of esperas) {
  await new Promise((r) => setTimeout(r, espera * 1000))
  try {
    const semToken = await pedir('/core/v1/saude')
    // A saúde exige X-Parceiro quando a autenticação é obrigatória (sem ele a resposta é 400).
    const comToken = await pedir('/core/v1/saude', {
      authorization: 'Bearer ' + token,
      'x-parceiro': 'demo',
    })
    const adminSemToken = await pedir('/core/v1/admin/contas')
    const adminComTokenBff = await pedir('/core/v1/admin/contas', {
      authorization: 'Bearer ' + token,
    })
    if (semToken.status !== 401) falhou = 'rota sem token deveria ser recusada (401)'
    else if (adminSemToken.status !== 401) falhou = 'rota de administração aberta sem token'
    else if (adminComTokenBff.status !== 401)
      falhou = 'token do BFF não deveria abrir a administração'
    else if (comToken.status !== 200) falhou = 'saúde com token respondeu ' + comToken.status
    else {
      falhou = ''
      break
    }
  } catch {
    falhou = 'o Core não respondeu'
  }
}
if (falhou) {
  console.error('Smoke test falhou: ' + falhou)
  process.exit(1)
}
console.log('Smoke test ok: sem token recusa, administração fechada, com token responde.')
