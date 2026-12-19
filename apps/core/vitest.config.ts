import { defineConfig } from 'vitest/config'

export default defineConfig({
  root: import.meta.dirname,
  test: {
    name: 'core',
    environment: 'node',
    include: ['src/**/*.test.ts'],
    // O log técnico (uma linha JSON por pedido) fica calado nos testes; os testes capturam o seu.
    env: { CORE_LOG: 'off' },
  },
})
