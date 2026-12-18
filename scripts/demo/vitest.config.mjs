import { defineConfig } from 'vitest/config'

export default defineConfig({ test: { include: ['scripts/demo/*.test.ts'], environment: 'node' } })
