// Barra referências à marca original do Figma em arquivos versionados e novos arquivos do pacote UI.
// Os termos nunca ficam no código: vêm do segredo BRAND_TERMS (na pipeline) ou do arquivo
// local .figma-cache/brand-terms.txt (fora do Git). Um termo por linha.
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('..', import.meta.url))
const brandTermsFile = join(root, '.figma-cache', 'brand-terms.txt')
const source =
  process.env.BRAND_TERMS ??
  (existsSync(brandTermsFile) ? readFileSync(brandTermsFile, 'utf8') : '')
const terms = source
  .split(/\r?\n/)
  .map((t) => t.trim())
  .filter(Boolean)

if (terms.length === 0) {
  console.log('check-brand: nenhum termo configurado; checagem pulada.')
  process.exit(0)
}

const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const pattern = new RegExp(`\\b(?:${terms.map(escape).join('|')})\\b`, 'i')
const skip = /(^|\/)package-lock\.json$|\.(png|jpe?g|gif|webp|ico|woff2?|ttf|otf|pdf)$/i

const gitFiles = (args) =>
  execFileSync('git', ['ls-files', '-z', ...args], { cwd: root, encoding: 'utf8' }).split('\0')

const files = [
  ...new Set([
    ...gitFiles(['--cached']),
    ...gitFiles(['--others', '--exclude-standard', '--', 'packages/ui']),
  ]),
].filter((f) => f && !skip.test(f) && existsSync(join(root, f)))

const hits = []
for (const file of files) {
  const lines = readFileSync(join(root, file), 'utf8').split('\n')
  lines.forEach((line, i) => {
    if (pattern.test(line)) hits.push(`${file}:${i + 1}`)
  })
}

if (hits.length > 0) {
  // Mostra só onde está, nunca o termo, para não espalhar a marca nos logs.
  console.error(`check-brand: referência à marca original em ${hits.length} lugar(es):`)
  for (const h of hits) console.error(`  ${h}`)
  process.exit(1)
}
console.log(`check-brand: nenhuma referência à marca original em ${files.length} arquivos.`)
