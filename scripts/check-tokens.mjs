#!/usr/bin/env node
/**
 * Regra do design system: nenhuma cor (nem medida em px como valor livre) escrita à mão
 * no código das telas. Tudo deve vir dos tokens (classes como bg-surface, text-brand-primary).
 *
 * Cores fixas da marca e do motor de tema ficam em packages/ui/src/theme/.
 * Para uma exceção pontual e justificada, termine a linha com: // tokens-ignore
 *
 * Uso: node scripts/check-tokens.mjs [pasta relativa à raiz]   (padrão: apps/ib/src, apps/comercial/src e packages/ui/src)
 */
import { readFileSync, readdirSync, realpathSync, statSync } from 'node:fs'
import { join, relative, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const SOURCE_DIRS = ['apps/ib/src', 'apps/comercial/src', 'packages/ui/src']
const THEME_DIR = 'packages/ui/src/theme/'
const EXTENSIONS = /\.(tsx?|css)$/
const IGNORE_FILE = /\.test\.tsx?$/

export const rules = [
  {
    id: 'cor-hex',
    // Ignora âncoras como href="#add" e to="#cafe".
    pattern:
      /(?<![\w&/-])(?<!(?:href|to)=["'])#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3,4})(?![\w-])/g,
    hint: 'Use um token de cor (ex.: bg-surface, text-brand-primary, var(--ib-brand-primary)).',
  },
  {
    id: 'funcao-de-cor',
    pattern: /\b(?:rgba?|hsla?|hwb|oklch|oklab|lab|lch|color-mix)\(/g,
    hint: 'Use um token de cor em vez de rgb()/hsl()/oklch().',
  },
  {
    id: 'valor-livre',
    pattern: /\b[a-z][\w-]*-\[(?=[^\]]*(?:#|rgb|hsl|oklch|\d+px))[^\]]+\]/g,
    hint: 'Valor livre com cor ou px. Use um token (ex.: text-detail, h-control-md, rounded-lg).',
  },
]

/** Procura violações num texto. Retorna [{ line, rule, match, hint }]. */
export function checkSource(source) {
  const problems = []
  source.split(/\r?\n/).forEach((text, i) => {
    if (text.includes('tokens-ignore')) return
    for (const rule of rules) {
      for (const m of text.matchAll(rule.pattern)) {
        problems.push({ line: i + 1, rule: rule.id, match: m[0], hint: rule.hint })
      }
    }
  })
  return problems
}

function* walk(dir) {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name)
    if (statSync(full).isDirectory()) yield* walk(full)
    else yield full
  }
}

function main() {
  const root = fileURLToPath(new URL('..', import.meta.url))
  const targets = process.argv[2] ? [process.argv[2]] : SOURCE_DIRS
  let count = 0
  for (const file of targets.flatMap((target) => Array.from(walk(join(root, target))))) {
    const rel = relative(root, file).split(sep).join('/')
    if (!EXTENSIONS.test(rel) || IGNORE_FILE.test(rel)) continue
    if (rel.startsWith(THEME_DIR)) continue
    for (const p of checkSource(readFileSync(file, 'utf8'))) {
      count++
      console.error(`${rel}:${p.line}  [${p.rule}]  "${p.match}"  ${p.hint}`)
    }
  }
  if (count > 0) {
    console.error(`\n${count} valor(es) fixo(s) encontrado(s). Use os tokens do design system.`)
    process.exit(1)
  }
  console.log('check-tokens: nenhuma cor ou medida fixa encontrada.')
}

/** Roda só quando chamado pela linha de comando (não quando importado pelos testes). */
function isCli() {
  if (!process.argv[1]) return false
  const norm = (p) => realpathSync(p).toLowerCase()
  return norm(fileURLToPath(import.meta.url)) === norm(process.argv[1])
}

if (isCli()) main()
