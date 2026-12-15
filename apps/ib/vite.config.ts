import { createReadStream, existsSync } from 'node:fs'
import type { ServerResponse } from 'node:http'
import { join } from 'node:path'
import { fileURLToPath, URL } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'

const FIGMA_REF_DIR = fileURLToPath(new URL('../../.figma-cache/renders/norm', import.meta.url))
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
      const notFound = (res: ServerResponse) => {
        res.statusCode = 404
        res.end()
      }
      // O cache bruto do Figma nunca é servido direto, em nenhuma forma de endereço
      // (/.figma-cache, /%2Efigma-cache, /@fs/...). O server.fs.deny abaixo cobre o /@fs.
      server.middlewares.use((req, res, next) => {
        let path = req.url ?? ''
        try {
          path = decodeURIComponent(path)
        } catch {
          return notFound(res)
        }
        if (path.toLowerCase().includes('.figma-cache')) return notFound(res)
        next()
      })
      server.middlewares.use(FIGMA_REF_PREFIX, (req, res) => {
        let name: string
        try {
          name = decodeURIComponent((req.url ?? '').replace(/^\//, '').split('?')[0])
        } catch {
          return notFound(res)
        }
        const file = join(FIGMA_REF_DIR, name)
        if (!SAFE_NAME.test(name) || !existsSync(file)) return notFound(res)
        res.setHeader('Content-Type', 'image/png')
        res.setHeader('Cache-Control', 'no-store')
        createReadStream(file)
          .on('error', () => {
            if (!res.headersSent) res.statusCode = 404
            res.end()
          })
          .pipe(res)
      })
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  envDir: fileURLToPath(new URL('../..', import.meta.url)),
  plugins: [react(), tailwindcss(), figmaRefs()],
  server: {
    // Padrões do Vite + o cache do Figma (tem a marca original e não pode ser servido).
    fs: { deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/.figma-cache/**'] },
  },
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
})
