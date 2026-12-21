// Publica um serviço no Render e ESPERA o deploy ficar `live` (ou falha). Imprime só o SHA publicado,
// o que o Render informa, nunca o presumido. Segredos só por variável de ambiente; nada é impresso.
// Uso: RENDER_API_KEY=... RENDER_SERVICE_ID=... COMMIT_ID=<sha> node scripts/homologacao/publicar-render.mjs <saida.txt>
import { writeFileSync } from 'node:fs'

const { RENDER_API_KEY: chave, RENDER_SERVICE_ID: servico, COMMIT_ID: commit } = process.env
if (!chave || !servico || !/^[0-9a-f]{40}$/.test(commit ?? '')) {
  console.error('Defina RENDER_API_KEY, RENDER_SERVICE_ID e COMMIT_ID (SHA de 40 caracteres).')
  process.exit(1)
}
const base = 'https://api.render.com/v1/services/' + encodeURIComponent(servico) + '/deploys'
const cabecalho = { Authorization: 'Bearer ' + chave, 'Content-Type': 'application/json' }
const falhas = new Set([
  'build_failed',
  'update_failed',
  'pre_deploy_failed',
  'canceled',
  'deactivated',
])
const espera = (ms) => new Promise((r) => setTimeout(r, ms))

const criado = await fetch(base, {
  method: 'POST',
  headers: cabecalho,
  body: JSON.stringify({ clearCache: 'do_not_clear', commitId: commit }),
})
if (!criado.ok) {
  // Diagnóstico sem segredo: o texto de erro do Render (sem a chave) e se a chave enxerga o serviço.
  const texto = (await criado.text().catch(() => '')).replace(chave, '***').slice(0, 300)
  const leitura = await fetch(base.replace(/\/deploys$/, ''), { headers: cabecalho }).catch(
    () => undefined,
  )
  console.error(
    'Render recusou o deploy (HTTP ' +
      criado.status +
      '). Resposta: ' +
      texto +
      ' | ler o serviço: HTTP ' +
      (leitura?.status ?? 'sem resposta') +
      ' | tamanho da chave: ' +
      chave.length +
      ' | tamanho do id: ' +
      servico.length,
  )
  process.exit(1)
}
const { id } = await criado.json()

const limite = Date.now() + 15 * 60 * 1000
while (Date.now() < limite) {
  await espera(10_000)
  const resposta = await fetch(base + '/' + encodeURIComponent(id), { headers: cabecalho })
  if (!resposta.ok) continue
  const deploy = await resposta.json()
  if (falhas.has(deploy.status)) {
    console.error('Deploy terminou com falha: ' + deploy.status)
    process.exit(1)
  }
  if (deploy.status === 'live') {
    const publicado = deploy.commit?.id ?? ''
    if (!/^[0-9a-f]{40}$/.test(publicado)) {
      console.error('O Render não informou o commit publicado.')
      process.exit(1)
    }
    writeFileSync(process.argv[2] ?? 'commit-publicado.txt', publicado + '\n')
    console.log('Deploy live: ' + publicado.slice(0, 7))
    process.exit(0)
  }
}
console.error('O deploy não ficou live em 15 minutos.')
process.exit(1)
