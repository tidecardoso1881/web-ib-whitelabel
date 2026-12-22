// Gera packages/contratos/openapi/core.v1.json a partir de rotasCoreV1 (SDD-00, 4.4).
// Uso, na raiz: node packages/contratos/scripts/gerar-openapi.ts
// (o mesmo que npx vitest run -u packages/contratos/src/openapi-core.test.ts).
// O pacote de contratos só importa zod e código próprio; o fs vem pelo process.getBuiltinModule.
import { textoOpenApiCore } from '../src/openapi-core.ts'

type Fs = { writeFileSync(caminho: URL, dados: string): void }
declare const process: { getBuiltinModule(nome: 'node:fs'): Fs }

const destino = new URL('../openapi/core.v1.json', import.meta.url)
process.getBuiltinModule('node:fs').writeFileSync(destino, textoOpenApiCore())
console.log(`OpenAPI do core gravado em ${destino.pathname}`)
