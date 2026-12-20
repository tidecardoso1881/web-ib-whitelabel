// Registro de versões da homologação: grava versoes-homologacao.json (vira artefato da esteira).
// Só SHA, data e nome do serviço: nenhum segredo. Uso: node scripts/homologacao/versoes.mjs <saida.json>
import { writeFileSync } from 'node:fs'

const sha = process.env.GITHUB_SHA ?? ''
if (!/^[0-9a-f]{40}$/.test(sha)) {
  console.error('GITHUB_SHA ausente ou inválido.')
  process.exit(1)
}
const registro = {
  gerado_em: new Date().toISOString(),
  ambiente: 'homologacao',
  servicos: { core: { sha }, bff: { sha } },
}
writeFileSync(
  process.argv[2] ?? 'versoes-homologacao.json',
  JSON.stringify(registro, null, 2) + '\n',
)
console.log('Versões registradas: ' + sha.slice(0, 7))
