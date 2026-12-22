import { defineConfig } from 'vitest/config'

export default defineConfig({
  root: import.meta.dirname,
  test: {
    name: 'core',
    environment: 'node',
    include: ['src/**/*.test.ts', 'test/**/*.test.ts'],
    // Os testes [PG] recriam o schema do mesmo banco: um arquivo por vez.
    fileParallelism: false,
    // O log técnico (uma linha JSON por pedido) fica calado nos testes; os testes capturam o seu.
    env: { CORE_LOG: 'off' },
  },
})
