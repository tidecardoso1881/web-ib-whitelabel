// Registro de versões da homologação: grava versoes-homologacao.json (vira artefato da esteira).
// Só SHA, data e nome do serviço: nenhum segredo. O SHA é o que o Render informou como publicado
// (CORE_COMMIT, vindo de publicar-render.mjs), nunca o presumido.
// BFF: fora até sair o cartão do BFF_HOST/PORT (hoje escuta só em 127.0.0.1 e não pode ser publicado).
// Uso: CORE_COMMIT=<sha> node scripts/homologacao/versoes.mjs <saida.json>
import { writeFileSync } from 'node:fs'

const sha = process.env.CORE_COMMIT ?? ''
if (!/^[0-9a-f]{40}$/.test(sha)) {
  console.error('CORE_COMMIT ausente ou inválido.')
  process.exit(1)
}
const registro = {
  gerado_em: new Date().toISOString(),
  ambiente: 'homologacao',
  servicos: { core: { sha } },
}
writeFileSync(
  process.argv[2] ?? 'versoes-homologacao.json',
  JSON.stringify(registro, null, 2) + '\n',
)
console.log('Versões registradas: ' + sha.slice(0, 7))
