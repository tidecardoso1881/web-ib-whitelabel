// Garante que o serviço do Render acompanhe a branch pedida (padrão: develop) antes do deploy.
// Só altera a branch (PATCH /services/{id} com { branch }); nada de variáveis de ambiente. Sem segredo na saída.
// Uso: RENDER_API_KEY=... RENDER_SERVICE_ID=... node scripts/homologacao/definir-branch-render.mjs [branch]
const { RENDER_API_KEY: chave, RENDER_SERVICE_ID: servico } = process.env
const alvo = process.argv[2] ?? 'develop'
if (!chave || !servico || !/^[A-Za-z0-9._/-]+$/.test(alvo)) {
  console.error('Defina RENDER_API_KEY e RENDER_SERVICE_ID e use um nome de branch válido.')
  process.exit(1)
}
const url = 'https://api.render.com/v1/services/' + encodeURIComponent(servico)
const cabecalho = { Authorization: 'Bearer ' + chave, 'Content-Type': 'application/json' }

const leitura = await fetch(url, { headers: cabecalho })
if (!leitura.ok) {
  console.error('Não consegui ler o serviço no Render (HTTP ' + leitura.status + ').')
  process.exit(1)
}
const atual = (await leitura.json()).branch ?? ''
if (atual === alvo) {
  console.log('Branch do Render já é ' + alvo + '; nada a fazer.')
  process.exit(0)
}
console.log('Branch do Render era "' + atual + '"; trocando para "' + alvo + '".')
const troca = await fetch(url, {
  method: 'PATCH',
  headers: cabecalho,
  body: JSON.stringify({ branch: alvo }),
})
if (!troca.ok) {
  console.error('O Render recusou a troca de branch (HTTP ' + troca.status + ').')
  process.exit(1)
}
const depois = (await troca.json()).branch ?? ''
if (depois !== alvo) {
  console.error('A branch continua "' + depois + '" depois da troca.')
  process.exit(1)
}
console.log('Branch do Render agora é ' + depois + '.')
