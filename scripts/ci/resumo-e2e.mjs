// Resumo curto dos testes de navegador para o PR e para a página da rodada do CI.
// Lê o relatório JSON do Playwright e escreve markdown: totais, testes que falharam (com a
// primeira linha do erro) e testes instáveis (só passaram na segunda tentativa).
// Uso: node scripts/ci/resumo-e2e.mjs <relatorio.json> > resumo.md
// Variáveis opcionais: ESCOPO_MODO, ESCOPO_MOTIVO, RODADA_URL.
import { existsSync, readFileSync, realpathSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

export const MARCADOR = '<!-- resumo-e2e -->'
const LIMITE = 15

/** Texto vindo dos testes vai para um comentário público: sem markdown nem menções. */
function limpar(texto) {
  return String(texto ?? '')
    .replace(/\u001b\[[0-9;]*m/g, '')
    .replace(/[`|<>]/g, "'")
    .replace(/@/g, '@​')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 200)
}

/** Percorre as suítes e devolve cada teste com o caminho de títulos. */
function coletar(suites, titulos = [], saida = []) {
  for (const suite of suites ?? []) {
    const caminho =
      suite.title && !suite.title.endsWith('.ts') ? [...titulos, suite.title] : titulos
    for (const spec of suite.specs ?? []) {
      for (const teste of spec.tests ?? []) {
        const ultimo = teste.results?.at(-1)
        const erro = teste.results?.find((r) => r.error)?.error?.message ?? ultimo?.error?.message
        saida.push({
          titulo: [...caminho, spec.title].join(' › '),
          arquivo: `${spec.file}:${spec.line}`,
          projeto: teste.projectName,
          status: teste.status,
          erro: erro ? limpar(erro.split('\n').find((l) => l.trim()) ?? erro) : '',
        })
      }
    }
    coletar(suite.suites, caminho, saida)
  }
  return saida
}

export function resumir(relatorio, { modo = 'tudo', motivo = '', rodadaUrl = '' } = {}) {
  const linhas = [MARCADOR, '### Testes de navegador (E2E)', '']
  const escopo = modo === 'areas' ? `só as áreas alteradas (${limpar(motivo)})` : 'bateria completa'
  if (!relatorio) {
    linhas.push(
      `Escopo: ${escopo}.`,
      '',
      'O relatório não foi gerado: a rodada parou antes dos testes (ver o log).',
    )
  } else {
    const s = relatorio.stats ?? {}
    const min = Math.round((s.duration ?? 0) / 60000)
    // Erro fora dos testes (ex.: o servidor não subiu) não conta em stats.unexpected.
    const globais = (relatorio.errors ?? []).map((e) => limpar(e.message ?? e.value ?? e))
    const ok = (s.unexpected ?? 0) === 0 && globais.length === 0
    linhas.push(
      `${ok ? 'Passou' : 'Falhou'} · escopo: ${escopo} · ${min} min`,
      '',
      `| Aprovados | Falharam | Instáveis | Pulados |`,
      `| --- | --- | --- | --- |`,
      `| ${s.expected ?? 0} | ${s.unexpected ?? 0} | ${s.flaky ?? 0} | ${s.skipped ?? 0} |`,
    )
    const testes = coletar(relatorio.suites)
    const bloco = (titulo, lista) => {
      if (lista.length === 0) return
      linhas.push('', `**${titulo}**`, '')
      for (const t of lista.slice(0, LIMITE)) {
        const erro = t.erro ? ` — ${t.erro}` : ''
        linhas.push(
          `- ${limpar(t.titulo)} · ${limpar(t.projeto)} · \`${limpar(t.arquivo)}\`${erro}`,
        )
      }
      if (lista.length > LIMITE) linhas.push(`- e mais ${lista.length - LIMITE}`)
    }
    if (globais.length > 0) {
      linhas.push('', '**Erro fora dos testes**', '')
      for (const g of globais.slice(0, LIMITE)) linhas.push(`- ${g}`)
    }
    bloco(
      'Falharam',
      testes.filter((t) => t.status === 'unexpected'),
    )
    bloco(
      'Instáveis (passaram na 2ª tentativa)',
      testes.filter((t) => t.status === 'flaky'),
    )
  }
  if (rodadaUrl) linhas.push('', `[Rodada do CI e relatório completo](${rodadaUrl})`)
  return linhas.join('\n') + '\n'
}

function main() {
  const caminho = process.argv[2]
  const relatorio =
    caminho && existsSync(caminho) ? JSON.parse(readFileSync(caminho, 'utf8')) : null
  process.stdout.write(
    resumir(relatorio, {
      modo: process.env.ESCOPO_MODO,
      motivo: process.env.ESCOPO_MOTIVO,
      rodadaUrl: process.env.RODADA_URL,
    }),
  )
}

function isCli() {
  if (!process.argv[1]) return false
  const norm = (p) => realpathSync(p).toLowerCase()
  return norm(fileURLToPath(import.meta.url)) === norm(process.argv[1])
}

if (isCli()) main()
