import { defineConfig } from 'vitest/config'
export default defineConfig({
  root: import.meta.dirname,
  test: { name: 'app', environment: 'node', include: ['src/**/*.test.ts'] },
})
