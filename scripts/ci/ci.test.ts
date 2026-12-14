import { describe, expect, it } from 'vitest'
// @ts-expect-error script em JavaScript puro, sem tipos
import { arquivosProibidos } from './repo-limpo.mjs'
// @ts-expect-error script em JavaScript puro, sem tipos
import { escopoE2E } from './escopo-e2e.mjs'
// @ts-expect-error script em JavaScript puro, sem tipos
import { MARCADOR, resumir } from './resumo-e2e.mjs'

describe('repo-limpo', () => {
  const proibidos = (lista: string[]) =>
    arquivosProibidos(lista).map((a: { arquivo: string }) => a.arquivo)

  it.each([
    '_orquestra/KANBAN.md',
    'orquestra/zbook/P23b-cobranca-lista-pagadores.md',
    'P24-1-monorepo-mover-para-apps-ib.md',
    '.worktrees/codex-1/src/x.ts',
    'test-results/resultado.json',
    'playwright-report/index.html',
    '.figma-cache/arquivo.json',
    'log/claude-1.log',
    '.env.local',
    'apps/ib/.env',
    'print-da-tela.png',
    'e2e/pix/tela.png',
    '.claude/settings.local.json',
  ])('barra %s', (arquivo) => {
    expect(proibidos([arquivo])).toEqual([arquivo])
  })

  it.each([
    '.env.example',
    'apps/ib/public/marcas/sinergia/logo.png',
    'apps/ib/src/features/pix/qr.png',
    'design-system/brands/sinergia-soft/logo.svg',
    'gestao-projeto/entregas/p18b/1-inicio.png',
    'e2e/pix/fixtures-qa/qr.png',
    'e2e/aprovacoes/p06-integracao.spec.ts',
    'gestao-projeto/licoes-aprendidas.md',
    'README.md',
  ])('aceita %s', (arquivo) => {
    expect(proibidos([arquivo])).toEqual([])
  })
})

describe('escopo-e2e', () => {
  const areasE2E = ['base', 'cobranca', 'extrato', 'pix', 'recursos', 'regressao', 'varredura']
  const grafo: Record<string, string[]> = {
    'apps/ib/src/features/pix/PixPage.tsx': ['apps/ib/src/features/home/Home.tsx'],
    'apps/ib/src/features/home/Home.tsx': ['apps/ib/src/app/router.tsx'],
    'apps/ib/src/features/cobranca/Emissao.tsx': ['apps/ib/src/features/portal/Layout.tsx'],
  }
  const dependentes = (arquivo: string) => grafo[arquivo] ?? []
  const escopo = (arquivos: string[]) => escopoE2E(arquivos, { areasE2E, dependentes })

  it('só documentação: nenhum teste de navegador', () => {
    expect(escopo(['gestao-projeto/03-changelog.md', 'README.md']).modo).toBe('nenhum')
  })

  it('só teste unitário: nenhum teste de navegador', () => {
    expect(escopo(['apps/ib/src/features/pix/pix.test.ts']).modo).toBe('nenhum')
  })

  it('tela de uma área: roda a área, quem depende dela e a varredura', () => {
    const r = escopo(['apps/ib/src/features/pix/PixPage.tsx'])
    expect(r.modo).toBe('areas')
    expect(r.alvos).toEqual(['e2e/base/', 'e2e/pix/', 'e2e/regressao/', 'e2e/varredura/'])
  })

  it('teste de navegador de uma área: roda a área', () => {
    expect(escopo(['e2e/extrato/h5-1-lista.spec.ts']).alvos).toContain('e2e/extrato/')
  })

  it('serviço simulado de um domínio só: roda as áreas dele', () => {
    const r = escopo(['apps/ib/src/servicos/simulado/dda.ts'])
    expect(r.alvos).toEqual(['e2e/cobranca/', 'e2e/extrato/', 'e2e/regressao/', 'e2e/varredura/'])
  })

  it.each([
    ['componente comum', 'apps/ib/src/components/actions/Button.tsx'],
    ['serviço comum', 'apps/ib/src/servicos/simulado/lancamentos.ts'],
    ['apoio dos testes', 'e2e/support/fixtures.ts'],
    ['apoio de uma área', 'e2e/base/p00-operacoes.ts'],
    ['configuração', 'package.json'],
    ['pipeline', '.github/workflows/ci.yml'],
    ['pacote', 'packages/tema/src/index.ts'],
  ])('%s: roda tudo', (_nome, arquivo) => {
    expect(escopo([arquivo]).modo).toBe('tudo')
  })

  it('tela usada por outra sem testes próprios: roda tudo', () => {
    expect(escopo(['apps/ib/src/features/cobranca/Emissao.tsx']).modo).toBe('tudo')
  })
})

describe('resumo-e2e', () => {
  const relatorio = {
    stats: { expected: 10, unexpected: 1, flaky: 1, skipped: 2, duration: 120_000 },
    suites: [
      {
        title: 'pix/h6-2-pagar.spec.ts',
        specs: [
          {
            title: 'H6.2-a paga com `token` @alguem',
            file: 'pix/h6-2-pagar.spec.ts',
            line: 12,
            tests: [
              {
                projectName: 'tablet-claro',
                status: 'unexpected',
                results: [{ error: { message: '\u001b[31mExpected visible\u001b[0m\nlinha 2' } }],
              },
            ],
          },
          {
            title: 'H6.2-b',
            file: 'pix/h6-2-pagar.spec.ts',
            line: 30,
            tests: [{ projectName: 'computador-escuro', status: 'flaky', results: [{}, {}] }],
          },
        ],
      },
    ],
  }

  it('mostra totais, falhas e instáveis, sem markdown nem menções vindos dos testes', () => {
    const md = resumir(relatorio, { modo: 'areas', motivo: 'áreas: pix' })
    expect(md.startsWith(MARCADOR)).toBe(true)
    expect(md).toContain('| 10 | 1 | 1 | 2 |')
    expect(md).toContain('Falhou · escopo: só as áreas alteradas')
    expect(md).toContain("H6.2-a paga com 'token' @​alguem")
    expect(md).toContain('Expected visible')
    expect(md).not.toContain('linha 2')
    expect(md).toContain('Instáveis')
  })

  it('erro fora dos testes conta como falha', () => {
    const md = resumir({
      stats: { expected: 0 },
      errors: [{ message: 'Timed out waiting for server' }],
      suites: [],
    })
    expect(md).toContain('Falhou')
    expect(md).toContain('Timed out waiting for server')
  })

  it('sem relatório: avisa que a rodada parou antes dos testes', () => {
    expect(resumir(null)).toContain('O relatório não foi gerado')
  })
})
