import { parseArgs } from 'node:util'
import { fileURLToPath } from 'node:url'
import { build, createServer, preview } from 'vite'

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

  const interna = { host: '127.0.0.1', port: portaIb, strictPort: true }
  const entrada = { host: values.host ?? 'localhost', port, strictPort: true }
  const servidores = []

  async function subir(config, opcoes) {
    if (modo === 'preview') {
      const servidor = await preview({ ...config, preview: opcoes })
      servidores.push(servidor)
      return servidor
    }
    const servidor = await createServer({ ...config, server: opcoes })
    servidores.push(servidor)
    return servidor.listen()
  }

  async function fechar() {
    await Promise.all(servidores.map((servidor) => servidor.close()))
  }

  try {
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
