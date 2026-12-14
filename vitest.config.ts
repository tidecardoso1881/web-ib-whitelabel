import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    projects: ['./apps/ib/vitest.config.ts', './apps/comercial/vitest.config.ts'],
  },
})
