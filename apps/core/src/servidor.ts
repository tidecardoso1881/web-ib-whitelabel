import { createHash, randomUUID, timingSafeEqual } from 'node:crypto'
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http'
import { z } from 'zod'
import { identificadorSchema } from '@ib/contratos/comum'
import type { FiltrosExtratoCore } from '@ib/contratos/core-contas'
import {
  atorCoreSchema,
  canalCoreSchema,
  catalogoErrosCore,
  chaveIdempotenciaSchema,
  motivoCoreSchema,
  rotasCoreV1,
  type RotaCore,
} from '@ib/contratos/core-fundacao'
import { textoOpenApiCore } from '@ib/contratos/openapi-core'
import { ehRotaDeCobranca, ehRotaPublica, rotearCobranca } from './cobranca/roteador.ts'
import { ErroCore, detalhesDe } from './erro.ts'
import {
  repositorioLocal,
  type Contexto,
  type RepositorioCore,
  type Resultado,
} from './repositorio.ts'
import { repositorioDoAmbiente } from './repositorio-ambiente.ts'
import { PARCEIRO_DEMO } from './estado.ts'

// Servidor do core: roteia e valida pelo registro `rotasCoreV1` (SDD-00, 4.4). Rota fora do
// registro é `404 nao_encontrado`. `/core/...` sem versão é apelido de `/core/v1/...` (10.1).

export interface LinhaLog {
  quando: string
  nivel: 'info' | 'aviso' | 'erro'
  requisicao: string
  parceiro: string | null
  metodo: string
  rota: string
  status: number
  ms: number
  erro?: string
  pilha?: string
  apelido?: true
  avisos?: string[]
}

export interface OpcoesServidor {
  /** `demo` libera semente e compensação de boleto (R-23). Padrão: `CORE_AMBIENTE`, ou `demo`. */
  ambiente?: string
  /** `aviso`: sem token só gera aviso no log. `exigir`: sem token válido é 401. */
  autenticacao?: 'aviso' | 'exigir'
  tokens?: { bff: readonly string[]; retaguarda: readonly string[] }
  /** Destino do log técnico (uma linha JSON por pedido, 9.4). */
  log?: (linha: LinhaLog) => void
}

const lista = (valor: string | undefined) =>
  (valor ?? '')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean)

function logPadrao(linha: LinhaLog) {
  if (process.env.CORE_LOG !== 'off') process.stdout.write(JSON.stringify(linha) + '\n')
}

const tabela = rotasCoreV1.map((rota: RotaCore) => ({
  rota,
  regex: new RegExp(
    '^' + rota.caminho.replaceAll('.', '\\.').replace(/\{(\w+)\}/g, '(?<$1>[^/]+)') + '$',
  ),
}))
/** Rotas que já existiam sem chave: no apelido a chave continua opcional. */
const semChaveNoApelido = new Set([
  'admin.ajustes.criar',
  'admin.boletos.compensar',
  'admin.semente.restaurar',
])
/** Leituras de dado de cliente: a retaguarda precisa informar o motivo (Q14.6, d). */
const leiturasDeCliente = new Set([
  'contas.obter',
  'contas.lancamentos',
  'contas.saldo',
  'contas.extrato',
  'contas.lancamento',
  'admin.contas.listar',
  'admin.boletos.listar',
])

/** Commit publicado: a hospedagem injeta `RENDER_GIT_COMMIT`; só os 7 primeiros caracteres saem. */
function commitPublicado(): string | null {
  const curto = process.env.RENDER_GIT_COMMIT?.trim().slice(0, 7).toLowerCase()
  return curto && /^[0-9a-f]{7}$/.test(curto) ? curto : null
}

const invalida = (detalhes?: ReturnType<typeof detalhesDe>) =>
  new ErroCore('entrada_invalida', detalhes)

function validar<T>(schema: z.ZodType<T>, entrada: unknown): T {
  const resultado = schema.safeParse(entrada)
  if (!resultado.success) throw invalida(detalhesDe(resultado.error))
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

const cabecalho = (req: IncomingMessage, nome: string) => {
  const valor = req.headers[nome]
  return Array.isArray(valor) ? valor.join(',') : valor
}

const digest = (texto: string) => createHash('sha256').update(texto).digest()
const confere = (apresentado: string, tokens: readonly string[]) =>
  tokens.map((token) => timingSafeEqual(digest(apresentado), digest(token))).includes(true)

type Papel = 'bff' | 'retaguarda' | 'sem-token'

export function criarServidor(
  repo: RepositorioCore = repositorioLocal(),
  opcoes: OpcoesServidor = {},
) {
  const ambiente = opcoes.ambiente ?? process.env.CORE_AMBIENTE ?? 'demo'
  const autenticacao =
    opcoes.autenticacao ?? (process.env.CORE_AUTENTICACAO === 'exigir' ? 'exigir' : 'aviso')
  const tokens = opcoes.tokens ?? {
    bff: lista(process.env.CORE_TOKEN_BFF),
    retaguarda: lista(process.env.CORE_TOKEN_RETAGUARDA),
  }
  const registrar = opcoes.log ?? logPadrao

  function autenticar(req: IncomingMessage, avisos: string[]): Papel {
    const apresentado = /^Bearer (\S+)$/.exec(cabecalho(req, 'authorization') ?? '')?.[1]
    if (apresentado === undefined) {
      if (cabecalho(req, 'authorization') !== undefined || autenticacao === 'exigir')
        throw new ErroCore('nao_autenticado')
      avisos.push('sem_token')
      return 'sem-token'
    }
    if (confere(apresentado, tokens.retaguarda)) return 'retaguarda'
    if (confere(apresentado, tokens.bff)) return 'bff'
    throw new ErroCore('nao_autenticado')
  }

  async function executar(
    req: IncomingMessage,
    res: ServerResponse,
    info: {
      rota?: string
      parceiro: string | null
      apelido: boolean
      avisos: string[]
      requisicao: string
    },
  ): Promise<{ status: number; corpo: unknown; texto?: string }> {
    const [caminho, consulta = ''] = (req.url ?? '').split('?', 2)
    const apelido = !caminho.startsWith('/core/v1/')
    info.apelido = apelido
    const canonico = apelido ? caminho.replace(/^\/core\//, '/core/v1/') : caminho
    const metodo = req.method ?? 'GET'
    let casada: { rota: RotaCore; parametros: Record<string, string> } | undefined
    for (const item of tabela) {
      const achou = item.rota.metodo === metodo && item.regex.exec(canonico)
      if (achou) {
        casada = { rota: item.rota, parametros: { ...achou.groups } }
        break
      }
    }
    if (!casada || (casada.rota.somenteDemo && ambiente !== 'demo'))
      throw new ErroCore('nao_encontrado')
    const { rota } = casada
    info.rota = rota.caminho.replace(/\{(\w+)\}/g, ':$1')

    const parceiroHeader = cabecalho(req, 'x-parceiro')
    const parceiroValido = identificadorSchema.safeParse(parceiroHeader)
    info.parceiro = parceiroValido.success ? parceiroValido.data : null
    let papel: Papel = 'sem-token'
    try {
      if (rota.id !== 'openapi.obter') {
        papel = autenticar(req, info.avisos)
        if (rota.admin && papel === 'bff') throw new ErroCore('nao_autenticado') // R-21
      }
    } catch (erro) {
      await registrarRecusa(erro, req, rota, info)
      throw erro
    }
    const retaguarda = papel === 'retaguarda' || (papel === 'sem-token' && rota.admin)

    // Cabeçalhos (4.1).
    const parametros: Record<string, string> = {}
    for (const [nome, valor] of Object.entries(casada.parametros)) {
      try {
        parametros[nome] = decodeURIComponent(valor)
      } catch {
        throw invalida()
      }
    }
    if (rota.caminhoParametros) validar(rota.caminhoParametros, parametros)
    let parceiro = info.parceiro ?? PARCEIRO_DEMO
    if (rota.parceiro && !parceiroHeader) {
      if (autenticacao === 'exigir' && !parametros.parceiro) throw invalida()
      info.avisos.push('sem_parceiro')
    } else if (parceiroHeader !== undefined && !parceiroValido.success) throw invalida()
    if (parametros.parceiro) {
      if (parceiroHeader && parametros.parceiro !== parceiro) throw invalida()
      parceiro = parametros.parceiro
    }
    info.parceiro = parceiro

    const atorHeader = cabecalho(req, 'x-ator')
    if (atorHeader !== undefined) validar(atorCoreSchema, atorHeader)
    // A rota do pagador do link é pública: não tem `X-Ator` (o ator é `publico:<link>`).
    if (rota.escrita && atorHeader === undefined && !ehRotaPublica(rota.id)) {
      if (autenticacao === 'exigir') {
        const erro = new ErroCore('nao_autenticado')
        await registrarRecusa(erro, req, rota, info)
        throw erro
      }
      info.avisos.push('sem_ator')
    }
    const canalHeader = cabecalho(req, 'x-canal')
    const canal = canalHeader === undefined ? undefined : validar(canalCoreSchema, canalHeader)
    const motivoHeader = cabecalho(req, 'x-motivo')
    let motivo: string | undefined
    if (motivoHeader !== undefined) {
      try {
        motivo = validar(motivoCoreSchema, decodeURIComponent(motivoHeader))
      } catch (erro) {
        throw erro instanceof ErroCore ? erro : invalida()
      }
    }
    const motivoObrigatorio = papel === 'retaguarda' && leiturasDeCliente.has(rota.id)
    if (motivoObrigatorio && !motivo) throw invalida()

    // Situação do parceiro (R-22, T-48, T-49).
    if (rota.id !== 'saude.obter' && rota.parceiro) {
      const situacao = await repo.doParceiro(parceiro).situacao()
      if (!situacao) throw new ErroCore('parceiro_indisponivel')
      if (!retaguarda && (situacao.situacao === 'suspenso' || !situacao.configurado))
        throw new ErroCore('parceiro_indisponivel')
    }

    const filtros = rota.consulta
      ? validar(rota.consulta, Object.fromEntries(new URLSearchParams(consulta)))
      : undefined
    const entrada = rota.pedido ? validar(rota.pedido, await corpo(req)) : undefined

    let chave: string | undefined
    if (rota.escrita) {
      const doCabecalho = cabecalho(req, 'idempotency-key')
      if (doCabecalho !== undefined) validar(chaveIdempotenciaSchema, doCabecalho)
      const doCorpo = rota.chaveNoCorpo
        ? (entrada as { idempotencia?: string } | undefined)?.idempotencia
        : undefined
      if (doCabecalho && doCorpo && doCabecalho !== doCorpo)
        throw invalida([{ campo: 'idempotencia', problema: 'diferente do cabeçalho' }])
      chave = doCabecalho ?? doCorpo
      if (!chave && !(apelido && semChaveNoApelido.has(rota.id)))
        throw new ErroCore('idempotencia_ausente')
    }
    const contexto: Contexto = {
      ator: atorHeader ?? 'sistema:legado',
      ...(canal && { canal }),
      requisicao: info.requisicao,
      ...(motivo && { motivo }),
      rota: rota.id,
      ...(chave && { chave }),
    }
    const dono = repo.doParceiro(parceiro)
    const ok = (corpoOk: unknown) => ({ status: rota.status, corpo: corpoOk })
    const escrita = (resultado: Resultado) => {
      if (resultado.repetida) res.setHeader('Idempotent-Replayed', 'true')
      // O apelido mantém o `200` de antes da v1 (os chamadores antigos não mudam).
      const status = apelido && resultado.status === 201 ? 200 : resultado.status
      return { status, corpo: resultado.corpo }
    }
    /** Etapa restrita recusada deixa rastro: quem pediu, qual alvo e por qual motivo (sem detalhe interno). */
    async function comRastroDeRecusa<T>(
      acaoDaRecusa: string,
      alvo: Record<string, string>,
      executar: () => Promise<T>,
    ) {
      try {
        return await executar()
      } catch (erro) {
        if (erro instanceof ErroCore)
          await repo
            .registrarTrilha({
              parceiro,
              acao: acaoDaRecusa,
              ator: contexto.ator,
              canal,
              requisicao: info.requisicao,
              motivo,
              depois: { ...alvo, erro: erro.erro },
            })
            .catch(() => undefined)
        throw erro
      }
    }
    async function lerDado<T>(buscar: () => Promise<T>) {
      const dado = await buscar()
      if (motivoObrigatorio && motivo)
        await repo.registrarTrilha({
          parceiro,
          acao: 'acesso_dado_cliente',
          ator: contexto.ator,
          canal,
          requisicao: info.requisicao,
          motivo,
          depois: { rota: rota.id },
        })
      return ok(dado)
    }

    // Cobrança: um único desvio. Produto, Master da conta (D1), motivo da retaguarda e rastro de
    // recusa são do roteador; as frentes não editam este arquivo (mapa de aderência, 4.1).
    if (ehRotaDeCobranca(rota.id)) {
      const resposta = await rotearCobranca(
        {
          rota,
          parceiro,
          parametros,
          filtros,
          entrada,
          contexto,
          papel,
          ator: atorHeader,
          cobranca: () => dono.cobranca(),
        },
        {
          configuracao: () => dono.configuracao(),
          registrarTrilha: (entradaTrilha) => repo.registrarTrilha(entradaTrilha),
        },
      )
      if (resposta.repetida) res.setHeader('Idempotent-Replayed', 'true')
      return { status: resposta.status, corpo: resposta.corpo }
    }

    switch (rota.id) {
      case 'contas.obter':
        return lerDado(() => dono.conta(parametros.conta))
      case 'contas.lancamentos':
        return lerDado(() => dono.lancamentos(parametros.conta, filtros as never))
      case 'transferencias.criar':
        return escrita(await dono.transferir(entrada as never, contexto))
      case 'estornos.criar':
      case 'admin.estornos.criar':
        return escrita(await dono.estornar(entrada as never, contexto))
      case 'admin.contas.listar':
        return lerDado(() => dono.listarContas())
      case 'admin.ajustes.criar':
        return escrita(await dono.ajustar(entrada as never, contexto))
      case 'admin.boletos.listar':
        return lerDado(() => dono.listarBoletos((filtros as { status?: never }).status))
      case 'admin.boletos.compensar':
        return escrita(await dono.compensar(parametros.id, contexto))
      case 'admin.parceiros.configuracao.obter':
        return ok(await dono.configuracao())
      case 'admin.parceiros.configuracao.criar':
        return escrita(await dono.gravarConfiguracao(entrada as never, contexto))
      case 'admin.parceiros.habilitar':
        return escrita(await dono.habilitar((entrada as { motivo: string }).motivo, contexto))
      case 'admin.empresas.cadastrar':
        return escrita(await dono.cadastrarEmpresa(entrada as never, contexto))
      case 'admin.empresas.obter':
        return ok(await dono.empresa(parametros.empresa))
      case 'admin.empresas.verificar':
        return escrita(await dono.verificarEmpresa(parametros.empresa, entrada as never, contexto))
      case 'admin.empresas.abertura':
        return comRastroDeRecusa(
          'empresa.abertura.recusar',
          { empresa: parametros.empresa },
          async () => escrita(await dono.pedirAbertura(parametros.empresa, contexto)),
        )
      case 'admin.pedidos.obter':
        return ok(await dono.pedido(parametros.pedido))
      case 'admin.pedidos.aprovar':
        return comRastroDeRecusa('conta.abrir.recusar', { pedido: parametros.pedido }, async () =>
          escrita(await dono.aprovarAbertura(parametros.pedido, entrada as never, contexto)),
        )
      case 'admin.contas.master.vincular':
        return comRastroDeRecusa('conta.master.recusar', { conta: parametros.conta }, async () =>
          escrita(await dono.vincularMaster(parametros.conta, entrada as never, contexto)),
        )
      case 'admin.contas.liberar':
        return comRastroDeRecusa('conta.liberar.recusar', { conta: parametros.conta }, async () =>
          escrita(await dono.liberarConta(parametros.conta, entrada as never, contexto)),
        )
      case 'admin.semente.restaurar':
        await repo.restaurar(contexto)
        return ok({ restaurada: true })
      case 'saude.obter':
        try {
          await repo.saude()
        } catch {
          throw new ErroCore('tente_novamente')
        }
        return ok({ ok: true, banco: 'ok', commit: commitPublicado() })
      case 'contas.saldo':
        return lerDado(() =>
          dono.saldo(
            parametros.conta,
            { retaguarda: papel === 'retaguarda', ator: atorHeader },
            (filtros as { em?: string }).em,
          ),
        )
      case 'contas.extrato':
        return lerDado(() =>
          dono.extrato(
            parametros.conta,
            { retaguarda: papel === 'retaguarda', ator: atorHeader },
            filtros as FiltrosExtratoCore,
          ),
        )
      case 'contas.lancamento':
        return lerDado(() =>
          dono.lancamento(
            parametros.conta,
            { retaguarda: papel === 'retaguarda', ator: atorHeader },
            parametros.lancamento,
          ),
        )
      // Casca do T-0a: as rotas da TEF são reconhecidas e não têm efeito. T-A1, T-A2 e T-C1
      // trocam estes casos pelo código real.
      case 'contas.transferencias.criar':
      case 'contas.transferencias.listar':
      case 'contas.transferencias.titular':
      case 'contas.transferencias.obter':
      case 'contas.transferencias.cancelar':
      case 'admin.contas.transferencias.listar':
      case 'admin.agendados.executar':
        throw new ErroCore('nao_encontrado')
      case 'openapi.obter':
        return { status: 200, corpo: undefined, texto: textoOpenApiCore() }
    }
    throw new ErroCore('nao_encontrado')
  }

  /** `401` e `403` em rota de escrita deixam rastro (RN-39). Falha ao gravar não muda a resposta. */
  async function registrarRecusa(
    erro: unknown,
    req: IncomingMessage,
    rota: RotaCore,
    info: { parceiro: string | null; requisicao: string },
  ) {
    if (!(erro instanceof ErroCore) || ![401, 403].includes(erro.status) || !rota.escrita) return
    const ator = atorCoreSchema.safeParse(cabecalho(req, 'x-ator'))
    try {
      await repo.registrarTrilha({
        parceiro: info.parceiro,
        acao: 'seguranca.recusa',
        ator: ator.success ? ator.data : 'desconhecido',
        requisicao: info.requisicao,
        depois: { rota: rota.id, erro: erro.erro },
      })
    } catch {
      // A recusa já vai para o log técnico.
    }
  }

  return createServer(async (req, res) => {
    const inicio = performance.now()
    const enviado = cabecalho(req, 'x-requisicao')
    const requisicao = enviado && /^[A-Za-z0-9_.:-]{1,150}$/.test(enviado) ? enviado : randomUUID()
    const info = {
      rota: undefined as string | undefined,
      parceiro: null as string | null,
      apelido: false,
      avisos: [] as string[],
      requisicao,
    }
    res.setHeader('Content-Type', 'application/json; charset=utf-8')
    res.setHeader('Cache-Control', 'no-store')
    res.setHeader('X-Requisicao', requisicao)
    let status = 200
    let erroLog: string | undefined
    let pilha: string | undefined
    try {
      const resposta = await executar(req, res, info)
      status = resposta.status
      let saida = resposta.texto ?? JSON.stringify(resposta.corpo)
      if (status >= 400) {
        // Erro de negócio guardado na idempotência: o corpo traz só `erro` e `mensagem`.
        const guardado = resposta.corpo as { erro: string; mensagem: string }
        erroLog = guardado.erro
        saida = JSON.stringify({ ...guardado, requisicao })
      }
      res.writeHead(status).end(saida)
    } catch (erro) {
      req.resume()
      const conhecido = erro instanceof ErroCore
      const codigo = conhecido ? erro.erro : 'erro_interno'
      status = catalogoErrosCore[codigo].status
      erroLog = codigo
      if (!conhecido) pilha = erro instanceof Error ? erro.stack : String(erro)
      const cabecalhos: Record<string, string> = {}
      if (conhecido && erro.tenteDepoisDe) cabecalhos['Retry-After'] = String(erro.tenteDepoisDe)
      res.writeHead(status, cabecalhos).end(
        JSON.stringify({
          erro: codigo,
          mensagem: catalogoErrosCore[codigo].mensagem,
          requisicao,
          ...(conhecido && erro.detalhes && { detalhes: erro.detalhes }),
        }),
      )
    } finally {
      registrar({
        quando: new Date().toISOString(),
        nivel:
          status >= 500 && status !== 503
            ? 'erro'
            : status === 503 || info.avisos.length
              ? 'aviso'
              : 'info',
        requisicao,
        parceiro: info.parceiro,
        metodo: req.method ?? '',
        rota: info.rota ?? '(sem rota)',
        status,
        ms: Math.round(performance.now() - inicio),
        ...(erroLog && { erro: erroLog }),
        ...(pilha && { pilha }),
        ...(info.apelido && { apelido: true as const }),
        ...(info.avisos.length && { avisos: info.avisos }),
      })
    }
  })
}

export function iniciarCore(porta = 5173) {
  const portaCore = Number(process.env.CORE_PORT ?? porta + 9)
  const host = enderecoDeEscuta(process.env)
  return criarServidor(repositorioDoAmbiente()).listen(portaCore, host)
}

/**
 * Padrão: só a própria máquina (127.0.0.1). A hospedagem define `CORE_HOST=0.0.0.0`, e então o Core
 * só sobe com `CORE_AUTENTICACAO=exigir` e os dois tokens: aberto na internet sem token, nunca.
 */
export function enderecoDeEscuta(env: NodeJS.ProcessEnv): string {
  const host = env.CORE_HOST?.trim() || '127.0.0.1'
  if (host === '127.0.0.1' || host === 'localhost') return host
  if (env.CORE_AUTENTICACAO !== 'exigir')
    throw new Error('CORE_HOST fora da máquina local exige CORE_AUTENTICACAO=exigir.')
  if (!lista(env.CORE_TOKEN_BFF).length || !lista(env.CORE_TOKEN_RETAGUARDA).length)
    throw new Error('CORE_HOST fora da máquina local exige CORE_TOKEN_BFF e CORE_TOKEN_RETAGUARDA.')
  return host
}

if (import.meta.main) iniciarCore(Number(process.env.PORT ?? 5173))
