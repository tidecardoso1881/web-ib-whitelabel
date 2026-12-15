import { parseArgs } from 'node:util'
import { once } from 'node:events'
import { fileURLToPath } from 'node:url'
import { build, createServer, preview } from 'vite'
import { criarServidor } from '../apps/cms/src/servidor.ts'
import { iniciarBff } from '../apps/bff/src/servidor.ts'

const raiz = new URL('../', import.meta.url)
const ib = { root: fileURLToPath(new URL('apps/ib/', raiz)), base: '/__ib/' }
const comercial = { root: fileURLToPath(new URL('apps/comercial/', raiz)) }
const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: { port: { type: 'string' }, host: { type: 'string' }, strictPort: { type: 'boolean' } },
})
const [modo] = positionals

if (modo === 'build') {
  await build(ib)
  await build(comercial)
} else {
  if (modo !== 'dev' && modo !== 'preview') throw new Error('Use dev, preview ou build.')
  const port = Number(values.port ?? (modo === 'dev' ? 5173 : 4173))
  const portaIb = Number(process.env.IB_PORT ?? port + 7)
  process.env.IB_PORT = String(portaIb)

  if (modo === 'dev') process.env.VITE_SERVICOS ??= 'api'
  const portaCms = Number(process.env.CMS_PORT ?? port + 8)
  const portaBff = Number(process.env.BFF_PORT ?? port + 10)
  const proxy = {
    '/api/cms/': 'http://127.0.0.1:' + portaCms,
    '/api/': 'http://127.0.0.1:' + portaBff,
  }
  const interna = { host: '127.0.0.1', port: portaIb, strictPort: true, proxy }
  const entrada = {
    host: values.host ?? 'localhost',
    port,
    strictPort: true,
    proxy,
    cors: false,
  }
  const cms = criarServidor()
  const bff = iniciarBff(port)
  const servidores = []

  async function subir(config, opcoes) {
    if (modo === 'preview') {
      const servidor = await preview({ ...config, preview: opcoes })
      servidores.push(servidor)
      return servidor
    }
    // Limita o acesso do Vite aos fontes de cada app e aos pacotes compartilhados.
    // O arquivo de marcas fica fora das duas listas.
    const fs = {
      allow: [
        config.root,
        ...['packages', 'node_modules'].map((nome) => fileURLToPath(new URL(nome, raiz))),
      ],
    }
    const servidor = await createServer({ ...config, server: { ...opcoes, fs } })
    servidores.push(servidor)
    return servidor.listen()
  }

  async function fechar() {
    cms.close()
    bff.close()
    await Promise.all(servidores.map((servidor) => servidor.close()))
  }

  try {
    await once(bff, 'listening')
    cms.listen(portaCms, '127.0.0.1')
    await once(cms, 'listening')
    await subir(ib, interna)
    const servidor = await subir(comercial, entrada)
    servidor.printUrls()
  } catch (erro) {
    await fechar()
    throw erro
  }

  for (const sinal of ['SIGINT', 'SIGTERM']) {
    process.once(sinal, async () => {
      await fechar()
    })
  }
}
