import { createReadStream, existsSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath, URL } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'

const FIGMA_REF_DIR = fileURLToPath(new URL('./.figma-cache/renders/norm', import.meta.url))
const FIGMA_REF_PREFIX = '/__figma-ref/'
const SAFE_NAME = /^[\w-]+\.png$/

/**
 * Serve os recortes do Figma do cache local para o catálogo /componentes.
 * Só existe no servidor de desenvolvimento (apply: 'serve'): nada disso entra no build.
 * Aceita apenas nomes simples de .png, sem pastas, para não expor outros arquivos.
 */
function figmaRefs(): Plugin {
  return {
    name: 'figma-refs-local',
    apply: 'serve',
    configureServer(server) {
      // O cache bruto do Figma nunca é servido direto (o Vite serve a pasta do projeto em dev).
      server.middlewares.use('/.figma-cache', (_req, res) => {
        res.statusCode = 404
        res.end()
      })
      server.middlewares.use(FIGMA_REF_PREFIX, (req, res) => {
        const name = decodeURIComponent((req.url ?? '').replace(/^\//, '').split('?')[0])
        const file = join(FIGMA_REF_DIR, name)
        if (!SAFE_NAME.test(name) || !existsSync(file)) {
          res.statusCode = 404
          res.end()
          return
        }
        res.setHeader('Content-Type', 'image/png')
        res.setHeader('Cache-Control', 'no-store')
        createReadStream(file).pipe(res)
      })
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(), figmaRefs()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
})
