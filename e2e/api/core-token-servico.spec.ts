import { spawn } from 'node:child_process'
import { expect, test } from '@playwright/test'

// Core em arquivo com CORE_AUTENTICACAO=exigir ligado ao BFF por token de serviço.
const TOKEN_BFF = 'token-bff-teste-integracao'
const TOKEN_RETAGUARDA = 'token-retaguarda-teste-integracao'
const CONTEXTO = { 'X-Parceiro': 'demo', 'X-Ator': 'vinculo:usuario-demo', 'X-Canal': 'web' }

test('core exige token e aceita o BFF com o token de serviço', async ({
  request,
  baseURL,
}, info) => {
  test.setTimeout(120_000)
  const porta = Number(new URL(baseURL ?? '').port) + 100 + 20 * info.parallelIndex
  const url = 'http://127.0.0.1:' + porta
  const core = 'http://127.0.0.1:' + (porta + 9)
  const servidor = spawn(
    process.execPath,
    ['scripts/servir-apps.mjs', 'dev', '--port', String(porta), '--host', '127.0.0.1'],
    {
      env: {
        ...process.env,
        CORE_DADOS: info.outputPath('core'),
        CORE_AUTENTICACAO: 'exigir',
        CORE_TOKEN_BFF: TOKEN_BFF,
        CORE_TOKEN_RETAGUARDA: TOKEN_RETAGUARDA,
        CORE_LOG: 'off',
        VITE_MODO_ADMIN: 'false',
      },
      stdio: ['ignore', 'ignore', 'inherit'],
      windowsHide: true,
    },
  )
  try {
    await expect
      .poll(
        async () => {
          if (servidor.exitCode !== null) throw new Error('Servidor encerrado')
          return request.get(url + '/api/contas', { headers: { 'X-Sessao': 'usuario-demo' } }).then(
            (r) => r.status(),
            () => 0,
          )
        },
        { timeout: 30000 },
      )
      .toBe(200)

    // a. Sem token o core recusa; com o token do BFF aceita.
    const semToken = await request.get(core + '/core/contas/atlas', { headers: CONTEXTO })
    expect(semToken.status()).toBe(401)
    const invalido = await request.get(core + '/core/contas/atlas', {
      headers: { ...CONTEXTO, Authorization: 'Bearer outro-token' },
    })
    expect(invalido.status()).toBe(401)
    const comToken = await request.get(core + '/core/contas/atlas', {
      headers: { ...CONTEXTO, Authorization: 'Bearer ' + TOKEN_BFF },
    })
    expect(comToken.status()).toBe(200)

    // b. O BFF fala com o core protegido usando o token de serviço.
    const contas = await request.get(url + '/api/contas', {
      headers: { 'X-Sessao': 'usuario-demo' },
    })
    expect(contas.status()).toBe(200)
    const extrato = await request.get(url + '/api/contas/atlas/saldo', {
      headers: { 'X-Sessao': 'usuario-demo' },
    })
    expect(extrato.status()).toBe(200)
  } finally {
    servidor.kill()
  }
})
