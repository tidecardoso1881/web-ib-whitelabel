import { createServer, type IncomingMessage } from 'node:http'
import { contaSchema } from '@ib/contratos/comum'
import { listarContasSchema, listaContasSchema } from '@ib/contratos/contas'
import { obterLancamentoSchema, saldoSchema } from '@ib/contratos/lancamentos'
import { clienteHttp, type ClienteCore } from './clienteCore.ts'
import { ErroBff, indisponivel, invalida, validar } from './erros.ts'
import { emReais, extrato } from './extrato.ts'
import { autorizar, contasDaSessao, obterConta } from './sessoes.ts'
import { transferir } from './transferencia.ts'

async function lerCorpo(req: IncomingMessage): Promise<unknown> {
  if (req.headers['content-type']?.split(';')[0].trim().toLowerCase() !== 'application/json')
    throw invalida()
  const partes: Buffer[] = []
  let tamanho = 0
  for await (const parte of req.iterator({ destroyOnReturn: false })) {
    tamanho += parte.length
    if (tamanho > 16384) throw invalida()
    partes.push(parte)
  }
  try {
    return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(Buffer.concat(partes)))
  } catch {
    throw invalida()
  }
}

function decodificar(valor: string) {
  try {
    return decodeURIComponent(valor)
  } catch {
    throw invalida()
  }
}

async function executar(req: IncomingMessage, base: ClienteCore) {
  const contas = contasDaSessao(req.headers['x-sessao'])
  const canal = req.headers['x-canal'] === 'app' ? 'app' : 'web'
  const core =
    base.comContexto?.({ ator: 'vinculo:' + String(req.headers['x-sessao']), canal }) ?? base
  const [caminho, parametros] = (req.url ?? '').split('?', 2)
  const consulta = new URLSearchParams(parametros)
  if (req.method === 'GET' && caminho === '/api/contas') {
    validar(listarContasSchema, Object.fromEntries(consulta))
    return listaContasSchema.parse({
      itens: await Promise.all(contas.map((id) => obterConta(core, id))),
    })
  }
  const rota = /^\/api\/contas\/([^/]+)(\/.*)?$/.exec(caminho)
  if (!rota) return
  const { conta } = validar(contaSchema, { conta: decodificar(rota[1]) })
  autorizar(contas, conta)
  const recurso = rota[2] ?? ''
  if (req.method === 'POST' && recurso === '/transferencias') {
    return transferir(core, contas, conta, await lerCorpo(req))
  }
  if (req.method !== 'GET') return
  if (!recurso) return obterConta(core, conta)
  if (recurso === '/saldo')
    return saldoSchema.parse({ saldo: (await obterConta(core, conta)).saldo })
  if (recurso === '/lancamentos') return extrato(core, conta, consulta)
  const detalhe = /^\/lancamentos\/([^/]+)$/.exec(recurso)
  if (detalhe) {
    const { id } = validar(obterLancamentoSchema, { conta, id: decodificar(detalhe[1]) })
    const movimento = (await core.lancamentos(conta, {})).find((item) => item.id === id)
    if (!movimento) throw new ErroBff(404, 'nao-encontrado', 'Lançamento não encontrado.')
    return emReais(movimento)
  }
}

export function criarServidor(core: ClienteCore) {
  return createServer(async (req, res) => {
    res.setHeader('Content-Type', 'application/json; charset=utf-8')
    res.setHeader('Cache-Control', 'no-store')
    try {
      const resultado = await executar(req, core)
      if (resultado === undefined) {
        req.resume()
        res.writeHead(501).end(JSON.stringify({ erro: 'nao_implementado' }))
      } else res.end(JSON.stringify(resultado))
    } catch (erro) {
      req.resume()
      const falha = erro instanceof ErroBff ? erro : indisponivel()
      res
        .writeHead(falha.status, falha.status === 503 ? { 'Retry-After': '1' } : {})
        .end(JSON.stringify({ erro: falha.erro, mensagem: falha.message }))
    }
  })
}

export function iniciarBff(porta = 5173) {
  const core = clienteHttp(
    process.env.CORE_URL ?? 'http://127.0.0.1:' + (process.env.CORE_PORT ?? porta + 9),
    {
      token: process.env.CORE_TOKEN_BFF,
      parceiro: process.env.CORE_PARCEIRO,
      prefixo: process.env.CORE_PREFIXO,
    },
  )
  return criarServidor(core).listen(Number(process.env.BFF_PORT ?? porta + 11), '127.0.0.1')
}

if (import.meta.main) iniciarBff(Number(process.env.PORT ?? 5173))
