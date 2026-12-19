import { once } from 'node:events'
import { createServer } from 'node:net'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { build, preview } from 'vite'
import { repositorioLocal as repositorioCms } from '../../apps/cms/src/repositorio.ts'
import { repositorioLocal as repositorioCore } from '../../apps/core/src/repositorio.ts'
import { marcaSalvaSchema } from '@ib/contratos/marcas'
import { criarServidor as criarCms } from '../../apps/cms/src/servidor.ts'
import { criarServidor as criarCore } from '../../apps/core/src/servidor.ts'
import { criarServidor as criarBff } from '../../apps/bff/src/servidor.ts'
import { clienteHttp } from '../../apps/bff/src/clienteCore.ts'
import { criarCaixa } from './caixa-de-email.mjs'
import { html, json, pagina, servidorPagina } from './paginas.mjs'

const dados = process.env.DEMO_DADOS
const pastaCms = dados ?? join(import.meta.dirname, '../../apps/cms/.dados')
const host = '127.0.0.1'
// Parceiro de demonstração: a marca Sinergia Soft do design system, gravada no CMS local com ID fixo.
const idSinergia = 'sinergia-soft'
// Mesma marca de packages/ui/src/theme/brands (o pacote do tema não roda em Node puro). O IB valida ao carregar.
const marcaSinergia = {
  id: idSinergia,
  name: 'Sinergia Soft',
  tagline: 'Tecnologia e Inovação',
  colors: { primary: '#3CC8C1', secondary: '#7FA7FF', base: '#0B1220', baseEnd: '#0D3B40' },
  logo: {
    default: '/brands/sinergia-soft/logo.svg',
    negative: '/brands/sinergia-soft/logo-negativo.svg',
    symbol: '/brands/sinergia-soft/symbol.svg',
  },
  background: { style: 'gradient' },
  login: { layout: 'split-left' },
  fonts: { brand: 'Montserrat' },
  defaultTheme: 'dark',
}
const url = (porta) => 'http://' + host + ':' + porta
const produtos = [
  ['Comercial', 5401, '/'],
  ['Marcas do CMS', 5402, '/'],
  ['Internet Banking', 5403, '/entrar'],
  ['IB da Sinergia', 5403, '/entrar?marca=' + idSinergia],
  ['Catálogo de componentes', 5403, '/componentes'],
  ['Retaguarda', 5404, '/'],
  ['Caixa de e-mail', 5407, '/'],
]
async function verificar([nome, porta, caminho]) {
  const destino = url(porta) + caminho
  const resposta = await fetch(destino, {
    method: 'HEAD',
    signal: AbortSignal.timeout(2500),
  }).catch(() => null)
  return { nome, url: destino, ok: resposta?.ok ?? false }
}

function indice() {
  const paginaInicial = pagina('indice.html')
  return servidorPagina(async (req, res, rota) => {
    if (rota === '/') return html(res, paginaInicial)
    if (rota === '/api/status') return json(res, await Promise.all(produtos.map(verificar)))
    res.writeHead(404).end()
  })
}

async function semearSinergia() {
  const arquivo = join(pastaCms, 'marcas.json')
  const texto = await readFile(arquivo, 'utf8').catch((erro) => {
    if (erro.code === 'ENOENT') return '[]'
    throw erro
  })
  const lista = marcaSalvaSchema.array().parse(JSON.parse(texto))
  if (lista.some((item) => item.id === idSinergia)) return
  const agora = new Date().toISOString()
  lista.push({ id: idSinergia, criadaEm: agora, atualizadaEm: agora, marca: marcaSinergia })
  await mkdir(pastaCms, { recursive: true })
  await writeFile(arquivo, JSON.stringify(lista))
}

function leitura() {
  const cms = criarCms(repositorioCms(pastaCms))
  const marcas = pagina('cms-leitura.html')
  return servidorPagina(async (req, res, rota) => {
    if (!['GET', 'HEAD'].includes(req.method)) return res.writeHead(405).end()
    if (rota === '/') return html(res, marcas)
    // O CMS só expõe GET por ID. Descobrimos os IDs no mesmo arquivo do repositório local.
    if (rota === '/api/cms/marcas') {
      const arquivo = join(pastaCms, 'marcas.json')
      const texto = await readFile(arquivo, 'utf8').catch((erro) => {
        if (erro.code === 'ENOENT') return '[]'
        throw erro
      })
      return json(
        res,
        marcaSalvaSchema
          .array()
          .parse(JSON.parse(texto))
          .map((item) => item.id),
      )
    }
    cms.emit('request', req, res)
  })
}

const fechar = []
async function ouvir(servidor, porta) {
  servidor.listen(porta, host)
  await once(servidor, 'listening')
}
async function subir(servidor, porta) {
  await ouvir(servidor, porta)
  fechar.push(
    () =>
      new Promise((resolve) => {
        servidor.close(resolve)
        servidor.closeAllConnections()
      }),
  )
}

async function iniciar() {
  for (let porta = 5400; porta <= 5407; porta++) {
    const teste = createServer()
    await ouvir(teste, porta)
    await new Promise((resolve) => teste.close(resolve))
  }
  const pasta = await mkdtemp(join(tmpdir(), 'ib-demo-'))
  fechar.push(() => rm(pasta, { recursive: true, force: true }))
  const apps = [
    {
      nome: 'comercial',
      porta: 5401,
      proxy: {
        // Antes da regra de /api abaixo: o formulário "Quero o meu banco" entrega na caixa de e-mail.
        '/api/mensagens': url(5407),
        '^/(entrar|banco|brands|tema|componentes|esqueci-a-senha|api)(/|\\?|$)': url(5403),
        '/assets/ib/': url(5403),
      },
    },
    {
      nome: 'ib',
      porta: 5403,
      proxy: { '/api/mensagens': url(5407), '/api/contas': url(5405), '/api/cms/': url(5402) },
    },
    { nome: 'retaguarda', porta: 5404, proxy: { '/core/admin/': url(5406) } },
  ]
  const configs = apps.map(({ nome }) => ({
    root: join(import.meta.dirname, '../../apps', nome),
    logLevel: 'error',
    define: {
      'import.meta.env.VITE_SERVICOS': JSON.stringify('simulado'),
      // Só na demo o formulário "Quero o meu banco" entrega os e-mails na caixa local.
      'import.meta.env.VITE_LEAD_CAIXA': JSON.stringify('true'),
    },
    resolve: {
      alias:
        nome === 'ib'
          ? [
              {
                find: /^@\/servicos$/,
                replacement: join(import.meta.dirname, 'servicos.ts').replaceAll('\\', '/'),
              },
            ]
          : [],
    },
    build: { outDir: join(pasta, nome), assetsDir: 'assets/' + nome, emptyOutDir: false },
  }))
  console.log('Preparando os produtos…')
  await Promise.all(configs.map((config) => build(config)))
  await subir(criarCore(repositorioCore(dados)), 5406)
  await subir(criarBff(clienteHttp(url(5406))), 5405)
  await semearSinergia()
  await subir(leitura(), 5402)
  await subir(criarCaixa(dados ? join(dados, 'mensagens.json') : undefined), 5407)
  for (const [i, { porta, proxy }] of apps.entries()) {
    const plugins =
      porta === 5403
        ? [
            {
              name: 'entrada-ib',
              configurePreviewServer(server) {
                server.middlewares.use((req, res, next) => {
                  if (req.url === '/') return res.writeHead(302, { Location: '/entrar' }).end()
                  next()
                })
              },
            },
          ]
        : []
    const servidor = await preview({
      ...configs[i],
      plugins,
      configFile: false,
      preview: { host, port: porta, strictPort: true, cors: false, proxy },
    })
    fechar.push(() => servidor.close())
  }
  await subir(indice(), 5400)
  console.log('Demo disponível em http://localhost:5400 — Ctrl+C para encerrar.')
}

async function encerrar() {
  for (const fecharServidor of fechar.reverse()) await fecharServidor()
}
try {
  await iniciar()
  await Promise.race([once(process, 'SIGINT'), once(process, 'SIGTERM')])
} catch (erro) {
  console.error(
    erro.code === 'EADDRINUSE'
      ? 'Porta ' + erro.port + ' ocupada. Libere a porta e tente novamente.'
      : erro.message,
  )
  process.exitCode = 1
} finally {
  await encerrar()
}
