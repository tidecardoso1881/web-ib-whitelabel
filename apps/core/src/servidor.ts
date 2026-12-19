import { createServer, type IncomingMessage } from 'node:http'
import { z } from 'zod'
import { boletoCoreSchema } from '@ib/contratos/core-boletos'
import {
  ajusteCoreSchema,
  periodoCoreSchema,
  transferenciaCoreSchema,
} from '@ib/contratos/core-contas'
import { ErroCore, repositorioLocal, type RepositorioCore } from './repositorio.ts'

function invalida() {
  return new ErroCore(400, 'entrada_invalida', 'Confira os dados enviados.')
}

function validar<T>(schema: z.ZodType<T>, entrada: unknown) {
  const resultado = schema.safeParse(entrada)
  if (!resultado.success) throw invalida()
  return resultado.data
}

async function corpo(req: IncomingMessage): Promise<unknown> {
  const partes: Buffer[] = []
  let tamanho = 0
  for await (const parte of req.iterator({ destroyOnReturn: false })) {
    tamanho += parte.length
    if (tamanho > 16384) throw invalida()
    partes.push(parte)
  }
  if (!tamanho) return {}
  if (req.headers['content-type']?.split(';')[0].trim().toLowerCase() !== 'application/json')
    throw invalida()
  try {
    return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(Buffer.concat(partes)))
  } catch {
    throw invalida()
  }
}

async function executar(req: IncomingMessage, repo: RepositorioCore) {
  const [caminho, consulta] = (req.url ?? '').split('?', 2)
  if (req.method === 'GET') {
    if (caminho === '/core/admin/contas') return repo.listarContas()
    if (caminho === '/core/admin/boletos') {
      const filtros = z.strictObject({ status: boletoCoreSchema.shape.status.optional() })
      return repo.listarBoletos(
        validar(filtros, Object.fromEntries(new URLSearchParams(consulta))).status,
      )
    }
    const rota = /^\/core\/contas\/([^/]+)(\/lancamentos)?$/.exec(caminho)
    if (rota) {
      const id = validar(z.string().min(1).max(150), rota[1])
      if (!rota[2]) return repo.conta(id)
      const filtros = Object.fromEntries(new URLSearchParams(consulta))
      return repo.lancamentos(id, validar(periodoCoreSchema, filtros))
    }
  }
  if (req.method === 'POST') {
    const boleto = /^\/core\/admin\/boletos\/([^/]+)\/compensar$/.exec(caminho)
    if (boleto) {
      validar(z.strictObject({}), await corpo(req))
      return repo.compensar(validar(boletoCoreSchema.shape.id, boleto[1]))
    }
    switch (caminho) {
      case '/core/transferencias':
        return repo.transferir(validar(transferenciaCoreSchema, await corpo(req)))
      case '/core/admin/ajustes':
        return repo.ajustar(validar(ajusteCoreSchema, await corpo(req)))
      case '/core/admin/semente':
        validar(z.strictObject({}), await corpo(req))
        await repo.restaurar()
        return { restaurada: true }
    }
  }
  throw new ErroCore(404, 'nao_encontrado', 'Recurso não encontrado.')
}

export function criarServidor(repo = repositorioLocal()) {
  return createServer(async (req, res) => {
    res.setHeader('Content-Type', 'application/json; charset=utf-8')
    res.setHeader('Cache-Control', 'no-store')
    try {
      res.end(JSON.stringify(await executar(req, repo)))
    } catch (erro) {
      req.resume()
      if (erro instanceof ErroCore) {
        res.writeHead(erro.status).end(JSON.stringify({ erro: erro.erro, mensagem: erro.message }))
      } else {
        res
          .writeHead(500)
          .end(JSON.stringify({ erro: 'erro_interno', mensagem: 'Falha ao acessar as contas.' }))
      }
    }
  })
}

export function iniciarCore(porta = 5173) {
  const portaCore = Number(process.env.CORE_PORT ?? porta + 9)
  return criarServidor().listen(portaCore, '127.0.0.1')
}

if (import.meta.main) iniciarCore(Number(process.env.PORT ?? 5173))
