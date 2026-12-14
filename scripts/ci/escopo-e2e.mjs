// Decide quais testes de navegador (E2E) um PR precisa rodar, a partir dos arquivos alterados.
//   nenhum: só documentação mudou.
//   areas:  só telas (apps/ib/src/features/<area>) ou testes de uma área mudaram; roda essas
//           áreas, as que dependem delas (importam o código alterado) e a varredura geral.
//   tudo:   qualquer outra coisa (componentes, tema, serviços, pacotes, configuração, CI).
// O envio para develop e main sempre roda tudo: isso fica no workflow, não aqui.
import { appendFileSync, readdirSync, readFileSync, realpathSync, statSync } from 'node:fs'
import { join, posix } from 'node:path'
import { fileURLToPath } from 'node:url'
import { lerLista } from './repo-limpo.mjs'

const FEATURES = 'apps/ib/src/features/'

/** Pastas de tela cujo nome não é o da pasta de testes. */
export const mapaExtra = {
  admin: ['recursos'],
  // A Home também é coberta pela base (P00c: tentar de novo, saldo entre abas).
  home: ['base', 'regressao'],
  acesso: ['regressao'],
  catalog: ['base'],
  'theme-lab': ['base'],
}

/**
 * Serviços simulados de um domínio só, usados por uma área. Os demais (lançamentos, aprovações,
 * Pix, pagamentos, limites...) atravessam várias áreas: mudar um deles roda tudo.
 */
export const mapaServicos = {
  acessos: ['conta'],
  ajuda: ['ajuda'],
  cartoes: ['cartoes'],
  cobranca: ['cobranca', 'extrato'],
  dda: ['cobranca', 'extrato'],
  linksPagamento: ['cobranca'],
  multicontas: ['multicontas'],
  notificacoes: ['conta'],
  tarifas: ['tarifas'],
  usuario: ['conta'],
}

/** Sempre rodam junto com qualquer área: abrem todo o menu e as telas principais. */
export const sempre = ['varredura', 'regressao']

/** Arquivos que montam o app inteiro: importam todas as telas, mas não dependem delas. */
const raizes = [
  /^apps\/ib\/src\/main\.tsx$/,
  /^apps\/ib\/src\/app\/router\.tsx$/,
  /\.catalog\.tsx$/,
]

export function ehDocumentacao(arquivo) {
  return (
    /\.md$/i.test(arquivo) ||
    arquivo.startsWith('gestao-projeto/') ||
    arquivo.startsWith('design-system/docs/') ||
    arquivo === 'LICENSE'
  )
}

/** Teste unitário: roda nas checagens, não muda o que o navegador vê. */
export function ehTesteUnitario(arquivo) {
  return (
    /^(apps|packages)\/[^/]+\/src\/.+\.test\.tsx?$/.test(arquivo) ||
    /^scripts\/.+\.test\.ts$/.test(arquivo)
  )
}

/** Pasta de tela de um arquivo (ex.: "pix"), ou null. */
function telaDe(arquivo) {
  if (!arquivo.startsWith(FEATURES)) return null
  return arquivo.slice(FEATURES.length).split('/')[0] || null
}

/**
 * @param {string[]} arquivos alterados no PR
 * @param {{ areasE2E: string[], dependentes: (arquivo: string) => string[] }} projeto
 *   areasE2E: pastas de e2e/ (sem support); dependentes: arquivos que importam o arquivo dado.
 */
export function escopoE2E(arquivos, { areasE2E, dependentes }) {
  const codigo = arquivos.filter((a) => !ehDocumentacao(a) && !ehTesteUnitario(a))
  if (codigo.length === 0) {
    return { modo: 'nenhum', alvos: [], motivo: 'só documentação ou testes unitários' }
  }

  const areas = new Set()
  const telas = new Set()
  const naFila = []
  for (const arquivo of codigo) {
    // Só specs e fixtures ficam na área; um apoio (.ts) pode ser importado por outras áreas.
    const e2e = /^e2e\/([^/]+)\/(.+\.spec\.ts|(.+\/)?fixtures[^/]*\/.+)$/.exec(arquivo)
    if (e2e && e2e[1] !== 'support' && areasE2E.includes(e2e[1])) {
      areas.add(e2e[1])
    } else if (telaDe(arquivo)) {
      naFila.push(arquivo)
    } else if (/^apps\/ib\/src\/servicos\/simulado\/([^/.]+)\.ts$/.test(arquivo)) {
      const dominio = /simulado\/([^/.]+)\.ts$/.exec(arquivo)[1]
      const destinos = Object.hasOwn(mapaServicos, dominio) ? mapaServicos[dominio] : null
      if (!destinos)
        return { modo: 'tudo', alvos: [], motivo: `serviço comum alterado: ${arquivo}` }
      for (const d of destinos) if (areasE2E.includes(d)) areas.add(d)
    } else {
      return { modo: 'tudo', alvos: [], motivo: `arquivo comum alterado: ${arquivo}` }
    }
  }

  // Sobe pelas importações: quem usa o código alterado também precisa ser testado.
  const vistos = new Set(naFila)
  while (naFila.length > 0) {
    const arquivo = naFila.pop()
    if (raizes.some((r) => r.test(arquivo))) continue
    const tela = telaDe(arquivo)
    if (tela) telas.add(tela)
    for (const dep of dependentes(arquivo)) {
      if (vistos.has(dep)) continue
      vistos.add(dep)
      if (!/\.test\.tsx?$/.test(dep)) naFila.push(dep)
    }
  }

  for (const tela of telas) {
    const destinos = mapaExtra[tela] ?? (areasE2E.includes(tela) ? [tela] : null)
    if (!destinos) return { modo: 'tudo', alvos: [], motivo: `tela sem testes próprios: ${tela}` }
    for (const d of destinos) areas.add(d)
  }
  for (const s of sempre) if (areasE2E.includes(s)) areas.add(s)

  const alvos = [...areas].sort().map((a) => `e2e/${a}/`)
  return { modo: 'areas', alvos, motivo: `áreas: ${[...areas].sort().join(', ')}` }
}

// ---------- leitura do projeto (só na linha de comando) ----------

const EXTENSOES = ['', '.ts', '.tsx', '/index.ts', '/index.tsx']
const IMPORTACAO = /(?:from\s+|import\s*\(\s*|import\s+)['"]([^'"]+)['"]/g

function listar(dir, raiz, saida = []) {
  for (const nome of readdirSync(join(raiz, dir))) {
    const rel = posix.join(dir, nome)
    if (statSync(join(raiz, rel)).isDirectory()) listar(rel, raiz, saida)
    else if (/\.tsx?$/.test(nome)) saida.push(rel)
  }
  return saida
}

function resolver(origem, especificador, existentes) {
  let base
  if (especificador.startsWith('@/')) base = 'apps/ib/src/' + especificador.slice(2)
  else if (especificador.startsWith('.')) base = posix.join(posix.dirname(origem), especificador)
  else return null
  for (const ext of EXTENSOES) if (existentes.has(base + ext)) return base + ext
  return null
}

/** Mapa inverso de importações do app: arquivo -> arquivos que o importam. */
export function mapaDeDependentes(raiz) {
  const arquivos = listar('apps/ib/src', raiz)
  const existentes = new Set(arquivos)
  const inverso = new Map()
  for (const arquivo of arquivos) {
    const fonte = readFileSync(join(raiz, arquivo), 'utf8')
    for (const [, esp] of fonte.matchAll(IMPORTACAO)) {
      const alvo = resolver(arquivo, esp, existentes)
      if (!alvo) continue
      if (!inverso.has(alvo)) inverso.set(alvo, [])
      inverso.get(alvo).push(arquivo)
    }
  }
  return (arquivo) => inverso.get(arquivo) ?? []
}

function main() {
  const raiz = fileURLToPath(new URL('../..', import.meta.url))
  const arquivos = lerLista(readFileSync(0, 'utf8'))
  const areasE2E = readdirSync(join(raiz, 'e2e')).filter(
    (n) => n !== 'support' && statSync(join(raiz, 'e2e', n)).isDirectory(),
  )
  const resultado = escopoE2E(arquivos, { areasE2E, dependentes: mapaDeDependentes(raiz) })
  console.error(`escopo-e2e: ${resultado.modo} (${resultado.motivo})`)
  const linhas = `modo=${resultado.modo}\nalvos=${resultado.alvos.join(' ')}\nmotivo=${resultado.motivo.replace(/[\r\n]/g, ' ')}\n`
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, linhas)
  else process.stdout.write(linhas)
}

function isCli() {
  if (!process.argv[1]) return false
  const norm = (p) => realpathSync(p).toLowerCase()
  return norm(fileURLToPath(import.meta.url)) === norm(process.argv[1])
}

if (isCli()) main()
