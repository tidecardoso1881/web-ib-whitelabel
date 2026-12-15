import { createServer, type IncomingMessage } from 'node:http'
import { marcaIdSchema } from '@ib/contratos/marcas'
import { ErroEntrada, validarMarca } from './validacao.ts'
import { repositorioLocal, type RepositorioMarcas } from './repositorio.ts'

const limite = 8 * 1024 * 1024

async function corpo(req: IncomingMessage) {
  if (req.headers['content-type']?.split(';')[0].trim().toLowerCase() !== 'application/json') {
    throw new ErroEntrada(415, 'Envie a marca em JSON.')
  }
  const partes: Buffer[] = []
  let tamanho = 0
  for await (const parte of req.iterator({ destroyOnReturn: false })) {
    tamanho += parte.length
    if (tamanho > limite) throw new ErroEntrada(413, 'O corpo excede 8 MB.')
    partes.push(parte)
  }
  let dados: unknown
  try {
    dados = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(Buffer.concat(partes)))
  } catch {
    throw new ErroEntrada(400, 'JSON inválido.')
  }
  return validarMarca(dados)
}

async function executar(req: IncomingMessage, repo: RepositorioMarcas) {
  const caminho = req.url?.split('?')[0] ?? ''
  if (caminho === '/api/cms/marcas' && req.method === 'POST') {
    return { status: 201, dados: await repo.criar(await corpo(req)) }
  }
  const id = marcaIdSchema.safeParse(/^\/api\/cms\/marcas\/([^/]+)$/.exec(caminho)?.[1])
  if (id.success && (req.method === 'GET' || req.method === 'PUT')) {
    const dados =
      req.method === 'GET'
        ? await repo.buscar(id.data)
        : await repo.atualizar(id.data, await corpo(req))
    if (dados) return { status: 200, dados }
  }
  throw new ErroEntrada(404, 'Recurso não encontrado.')
}

const erros = {
  400: 'entrada_invalida',
  404: 'nao_encontrado',
  413: 'limite_excedido',
  415: 'tipo_invalido',
  500: 'erro_interno',
}

export function criarServidor(repo = repositorioLocal()) {
  return createServer(async (req, res) => {
    res.setHeader('Content-Type', 'application/json; charset=utf-8')
    res.setHeader('Cache-Control', 'no-store')
    try {
      const { status, dados } = await executar(req, repo)
      res.writeHead(status).end(JSON.stringify(dados))
    } catch (causa) {
      req.resume()
      const status = causa instanceof ErroEntrada ? causa.status : 500
      const mensagem = causa instanceof ErroEntrada ? causa.message : 'Falha ao acessar as marcas.'
      res.writeHead(status).end(JSON.stringify({ erro: erros[status], mensagem }))
    }
  })
}
