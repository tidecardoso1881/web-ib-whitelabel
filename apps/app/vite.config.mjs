import { defineConfig } from 'vite'
export default defineConfig({
  preview: { proxy: { '/api/contas': process.env.BFF_URL } },
})
