import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  test: {
    name: 'ib',
    dir: fileURLToPath(new URL('../..', import.meta.url)),
    include: [
      'apps/ib/src/**/*.test.{ts,tsx}',
      'packages/*/src/**/*.test.{ts,tsx}',
      'scripts/**/*.test.ts',
    ],
    // Testes de componentes usam o comentário `// @vitest-environment jsdom` no topo do arquivo.
    environment: 'node',
    setupFiles: [fileURLToPath(new URL('./src/test/setup.ts', import.meta.url))],
    // Os testes de acessibilidade (axe) passam de 5 s quando todos rodam juntos.
    testTimeout: 20_000,
  },
})
