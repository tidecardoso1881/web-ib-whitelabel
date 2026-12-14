// Guarda do repositório limpo (regra do Tide, 12/12): o GitHub é vitrine, então um PR não pode
// trazer arquivos de processo (pasta de orquestração, cartões, logs, pastas de trabalho, prints
// soltos, resultados de teste, configuração local). Recebe a lista de arquivos adicionados ou
// alterados no PR, um por linha ou separados por \0, pela entrada padrão.
import { readFileSync, realpathSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

/** Cada regra: padrão do caminho e o motivo mostrado no CI. */
export const regras = [
  [/(^|\/)_orquestra\//, 'pasta de orquestração'],
  [/(^|\/)\.worktrees\//, 'pasta de trabalho dos agentes'],
  [/(^|\/)(test-results|playwright-report|blob-report)\//, 'resultado de teste'],
  [/(^|\/)\.figma-cache\//, 'cache do Figma'],
  [/(^|\/)(agent-notes|scratch|tmp|videoIB)\//, 'rascunho ou anotação de agente'],
  [/(^|\/)\.codex\//, 'configuração local do Codex'],
  [/(^|\/)\.claude\/settings\.local\.json$/, 'configuração local do Claude'],
  [/\.(log|orig|rej)$/i, 'log ou sobra de merge'],
  [/(^|\/)\.env(\.(?!example$)[^/]+)?$/, 'arquivo de ambiente (pode ter segredo)'],
  [/(^|\/)P\d{2}[a-z]?(-\d+[a-z]?)?-[^/]+\.md$/, 'cartão de tarefa'],
  [/(^|\/)KANBAN\.md$/i, 'quadro da orquestração'],
]

/** Imagens e vídeos só entram nas pastas do produto e da documentação. */
const midia = /\.(png|jpe?g|gif|webp|bmp|tiff?|mp4|webm|mov|avi)$/i
const pastasDeMidia = [
  /^apps\/[^/]+\/(public|src)\//,
  /^packages\//,
  /^design-system\//,
  /^gestao-projeto\//,
  /^e2e\/(.+\/)?fixtures[^/]*\//,
]

/** Devolve os arquivos proibidos, cada um com o motivo. */
export function arquivosProibidos(arquivos) {
  const achados = []
  for (const arquivo of arquivos) {
    const regra = regras.find(([padrao]) => padrao.test(arquivo))
    if (regra) {
      achados.push({ arquivo, motivo: regra[1] })
    } else if (midia.test(arquivo) && !pastasDeMidia.some((p) => p.test(arquivo))) {
      achados.push({ arquivo, motivo: 'imagem ou vídeo fora das pastas do produto' })
    }
  }
  return achados
}

/** Lê a lista de arquivos (um por linha ou separados por \0). */
export function lerLista(texto) {
  // Com -z o git separa por \0, e um nome pode ter quebra de linha: aí só o \0 separa.
  return texto
    .split(texto.includes('\0') ? /\0+/ : /[\r\n]+/)
    .map((f) => f.trim())
    .filter(Boolean)
}

function main() {
  const achados = arquivosProibidos(lerLista(readFileSync(0, 'utf8')))
  if (achados.length === 0) {
    console.log('repo-limpo: nenhum arquivo de processo no PR.')
    return
  }
  console.error('repo-limpo: o PR traz arquivos que não entram na vitrine:')
  for (const { arquivo, motivo } of achados) console.error(`  - ${arquivo} (${motivo})`)
  console.error('Tire esses arquivos do commit (git rm --cached <arquivo>) e envie de novo.')
  process.exit(1)
}

function isCli() {
  if (!process.argv[1]) return false
  const norm = (p) => realpathSync(p).toLowerCase()
  return norm(fileURLToPath(import.meta.url)) === norm(process.argv[1])
}

if (isCli()) main()
