import { defineConfig, devices } from '@playwright/test'
import type { Opcoes } from './e2e/support/fixtures'

/**
 * Testes de ponta a ponta (E2E): abrem o banco num navegador de verdade e seguem os
 * critérios das histórias (Dado / Quando / Então). Rodam em 4 combinações:
 * computador e tablet, cada um no tema Escuro e no Claro. Convenção em e2e/README.md.
 */
const PORT = Number(process.env.PW_PORT ?? 4173)
const CI = !!process.env.CI

// Fora do CI dá para apontar para um Chromium já instalado (ex.: /opt/pw-browsers/chromium).
const executablePath = process.env.PW_CHROMIUM_PATH || undefined

const desktop = { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } }
// Tablet em pé (iPad Air), com toque. Chromium simula o tamanho e o toque.
const tablet = {
  ...devices['Desktop Chrome'],
  viewport: { width: 820, height: 1180 },
  hasTouch: true,
}

export default defineConfig<Opcoes>({
  testDir: './e2e',
  tsconfig: './tsconfig.e2e.json',
  fullyParallel: true,
  forbidOnly: CI,
  retries: CI ? 1 : 0,
  workers: CI ? 2 : undefined,
  // No CI, o JSON alimenta o resumo curto comentado no PR (scripts/ci/resumo-e2e.mjs).
  reporter: CI
    ? [
        ['list'],
        ['html', { open: 'never' }],
        ['github'],
        ['json', { outputFile: 'test-results/resultado-e2e.json' }],
      ]
    : [['list']],
  use: {
    baseURL: `http://localhost:${PORT}`,
    locale: 'pt-BR',
    timezoneId: 'America/Sao_Paulo',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    launchOptions: { executablePath },
  },
  projects: [
    { name: 'computador-escuro', use: { ...desktop, tema: 'dark', dispositivo: 'computador' } },
    { name: 'computador-claro', use: { ...desktop, tema: 'light', dispositivo: 'computador' } },
    { name: 'tablet-escuro', use: { ...tablet, tema: 'dark', dispositivo: 'tablet' } },
    { name: 'tablet-claro', use: { ...tablet, tema: 'light', dispositivo: 'tablet' } },
  ],
  // Faz o build dos dois apps e testa pelo encaminhamento do Comercial.
  webServer: {
    command: `npm run build && npm run preview -- --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}/montar`,
    reuseExistingServer: !CI,
    timeout: 180_000,
    // Liga a página de administração de recursos (P00b) só no build dos testes.
    env: { VITE_MODO_ADMIN: 'true' },
  },
})
