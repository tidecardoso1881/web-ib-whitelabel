import { fileURLToPath, URL } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, type ProxyOptions } from 'vite'

const ib = 'http://127.0.0.1:' + (process.env.IB_PORT ?? '5180')
const proxy: Record<string, string | ProxyOptions> = {
  '^/(entrar|esqueci-a-senha|banco|previa|tema|componentes|brands)(?=/|\\?|$)|^/favicon\\.svg(?:\\?|$)':
    {
      target: ib,
      rewrite: (path) => '/__ib' + path,
    },
  // O prefixo separa módulos, HMR e assets compilados dos dois apps.
  '/__ib/': { target: ib, ws: true },
  '/__figma-ref/': ib,
}

export default defineConfig({
  envDir: fileURLToPath(new URL('../..', import.meta.url)),
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  server: { proxy },
  preview: { proxy },
})
