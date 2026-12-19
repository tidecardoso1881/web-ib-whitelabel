import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    projects: [
      './apps/ib/vitest.config.ts',
      './apps/comercial/vitest.config.ts',
      './apps/cms/vitest.config.ts',
      './apps/core/vitest.config.ts',
      './apps/bff/vitest.config.ts',
      './apps/app/vitest.config.ts',
      './apps/retaguarda/vitest.config.ts',
    ],
  },
})
