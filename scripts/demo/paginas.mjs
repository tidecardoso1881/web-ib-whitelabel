import { readFileSync } from 'node:fs'
import { createServer } from 'node:http'

const tema = readFileSync(new URL('../../packages/ui/src/theme/theme.css', import.meta.url), 'utf8')
const estilo = readFileSync(new URL('demo.css', import.meta.url), 'utf8')

export function pagina(nome) {
  return readFileSync(new URL(nome, import.meta.url), 'utf8')
}

export function servidorPagina(atender) {
  return createServer(async (req, res) => {
    res.setHeader('Cache-Control', 'no-store')
    res.setHeader('X-Content-Type-Options', 'nosniff')
    res.setHeader(
      'Content-Security-Policy',
      "default-src 'self'; frame-ancestors 'none'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: http://127.0.0.1:5403",
    )
    if (req.url === '/demo.css')
      return res
        .writeHead(200, { 'Content-Type': 'text/css; charset=utf-8' })
        .end(tema + '\n' + estilo)
    try {
      await atender(req, res, req.url.split('?')[0])
    } catch {
      req.resume()
      res.writeHead(500).end('Falha ao acessar os dados da demonstração.')
    }
  })
}

export function html(res, conteudo) {
  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }).end(conteudo)
}
export function json(res, dados, status = 200) {
  res
    .writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' })
    .end(JSON.stringify(dados))
}
