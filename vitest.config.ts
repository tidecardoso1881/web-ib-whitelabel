import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  test: {
    include: ['src/**/*.test.{ts,tsx}', 'scripts/**/*.test.ts'],
    // Testes de componentes usam o comentário `// @vitest-environment jsdom` no topo do arquivo.
    environment: 'node',
    setupFiles: ['src/test/setup.ts'],
    // Os testes de acessibilidade (axe) passam de 5 s quando todos rodam juntos.
    testTimeout: 20_000,
  },
})
