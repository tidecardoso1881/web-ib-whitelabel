import { parseArgs } from 'node:util'
import { once } from 'node:events'
import { fileURLToPath } from 'node:url'
import { build, createServer, preview } from 'vite'
import { criarServidor } from '../apps/cms/src/servidor.ts'
import { iniciarBff } from '../apps/bff/src/servidor.ts'
import { criarServidor as criarCore } from '../apps/core/src/servidor.ts'
import { repositorioLocal } from '../apps/core/src/repositorio.ts'

const raiz = new URL('../', import.meta.url)
const ib = { root: fileURLToPath(new URL('apps/ib/', raiz)), base: '/__ib/' }
const retaguarda = { root: fileURLToPath(new URL('apps/retaguarda/', raiz)), base: '/retaguarda/' }
const comercial = { root: fileURLToPath(new URL('apps/comercial/', raiz)) }
const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: { port: { type: 'string' }, host: { type: 'string' }, strictPort: { type: 'boolean' } },
})
const [modo] = positionals

if (modo === 'build') {
  await build(ib)
  await build(comercial)
  await build(retaguarda)
} else {
  if (modo !== 'dev' && modo !== 'preview') throw new Error('Use dev, preview ou build.')
  const port = Number(values.port ?? (modo === 'dev' ? 5173 : 4173))
  const portaIb = Number(process.env.IB_PORT ?? port + 7)
  process.env.IB_PORT = String(portaIb)

  if (modo === 'dev') process.env.VITE_SERVICOS ??= 'api'
  const portaCms = Number(process.env.CMS_PORT ?? port + 8)
  const portaBff = Number(process.env.BFF_PORT ?? port + 11)
  const proxy = {
    '/api/cms/': 'http://127.0.0.1:' + portaCms,
    '/api/': 'http://127.0.0.1:' + portaBff,
  }
  const interna = { host: '127.0.0.1', port: portaIb, strictPort: true }
  const portaCore = Number(process.env.CORE_PORT ?? port + 9)
  const portaRetaguarda = port + 10
  const entrada = {
    host: values.host ?? 'localhost',
    port,
    strictPort: true,
    proxy: {
      '^/core/admin/': 'http://127.0.0.1:' + portaCore,
      '^/retaguarda(?:/|\\?|$)': {
        target: 'http://127.0.0.1:' + portaRetaguarda,
        ws: true,
        rewrite: (path) => path.replace(/^\/retaguarda(?=\?|$)/, '/retaguarda/'),
      },
      ...proxy,
    },
    cors: false,
  }
  const core = criarCore(repositorioLocal(process.env.CORE_DADOS))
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
    core.close()
    cms.close()
    bff.close()
    await Promise.all(servidores.map((servidor) => servidor.close()))
  }

  try {
    await once(bff, 'listening')
    cms.listen(portaCms, '127.0.0.1')
    await once(cms, 'listening')
    core.listen(portaCore, '127.0.0.1')
    await once(core, 'listening')
    await subir(retaguarda, { ...interna, port: portaRetaguarda })
    await subir(ib, { ...interna, proxy })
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
