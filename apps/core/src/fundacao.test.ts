import { once } from 'node:events'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { afterEach, expect, test, vi } from 'vitest'
import {
  contaCoreSchema,
  lancamentoCoreSchema,
  operacaoCoreSchema,
} from '@ib/contratos/core-contas'
import {
  erroCoreSchema,
  rotasCoreV1,
  saudeCoreSchema,
  type CodigoErroCore,
  type IdRotaCore,
} from '@ib/contratos/core-fundacao'
import { carregarRotasDasFrentes } from './cobranca/roteador.ts'
import { ErroCore } from './erro.ts'
import { completar, configuracaoInicial, estadoSchema } from './estado.ts'
import { repositorioLocal } from './repositorio-arquivo.ts'
import type { RepositorioCore } from './repositorio.ts'
import { semente, type SementeCore } from './semente.ts'
import { criarServidor, type LinhaLog, type OpcoesServidor } from './servidor.ts'
import type { GanchosTrilha } from './trilha.ts'

interface Montagem {
  agora?: Date
  ambiente?: string
  autenticacao?: 'aviso' | 'exigir'
  tokens?: OpcoesServidor['tokens']
  ganchos?: GanchosTrilha
  estado?: (estado: SementeCore) => void
  envolver?: (repo: RepositorioCore) => RepositorioCore
}

const encerrar: (() => Promise<void>)[] = []
afterEach(async () => {
  for (const fechar of encerrar.splice(0)) await fechar()
})

async function montar(opcoes: Montagem = {}) {
  const raiz = join(import.meta.dirname, '../.dados')
  await mkdir(raiz, { recursive: true })
  const pasta = await mkdtemp(join(raiz, 'fundacao-'))
  if (opcoes.estado) {
    const estado = semente(opcoes.agora)
    opcoes.estado(estado)
    await writeFile(join(pasta, 'core.json'), JSON.stringify(estado))
  }
  const { agora } = opcoes
  const base = repositorioLocal(pasta, { agora: agora && (() => agora), ganchos: opcoes.ganchos })
  const repo = opcoes.envolver ? opcoes.envolver(base) : base
  const logs: LinhaLog[] = []
  const servidor = criarServidor(repo, {
    ambiente: opcoes.ambiente ?? 'demo',
    autenticacao: opcoes.autenticacao ?? 'aviso',
    tokens: opcoes.tokens ?? { bff: [], retaguarda: [] },
    log: (linha) => logs.push(linha),
  })
  servidor.listen(0, '127.0.0.1')
  await once(servidor, 'listening')
  const endereco = servidor.address()
  if (!endereco || typeof endereco === 'string') throw new Error('Porta indisponível.')
  encerrar.push(async () => {
    servidor.close()
    await once(servidor, 'close')
    await rm(pasta, { recursive: true, force: true })
  })
  const url = 'http://127.0.0.1:' + endereco.port
  let contador = 0
  async function chamar(
    metodo: 'GET' | 'POST',
    caminho: string,
    { corpo, cabecalhos }: { corpo?: unknown; cabecalhos?: Record<string, string> } = {},
  ) {
    const resposta = await fetch(url + caminho, {
      method: metodo,
      headers: {
        ...(corpo !== undefined && { 'Content-Type': 'application/json' }),
        ...cabecalhos,
      },
      ...(corpo !== undefined && { body: JSON.stringify(corpo) }),
    })
    return {
      status: resposta.status,
      corpo: (await resposta.json()) as any,
      cabecalhos: resposta.headers,
    }
  }
  const padrao = { 'X-Parceiro': 'demo', 'X-Ator': 'operador:ana' }
  return {
    repo,
    logs,
    url,
    chamar,
    pasta,
    ler: (caminho: string, cabecalhos: Record<string, string> = {}) =>
      chamar('GET', '/core/v1' + caminho, { cabecalhos: { ...padrao, ...cabecalhos } }),
    /** Escrita na v1 com chave nova (ou a informada). */
    escrever: (
      caminho: string,
      corpo: unknown,
      chave = 'chave-' + ++contador,
      cabecalhos: Record<string, string> = {},
    ) =>
      chamar('POST', '/core/v1' + caminho, {
        corpo,
        cabecalhos: { ...padrao, 'Idempotency-Key': chave, ...cabecalhos },
      }),
    /** O arquivo do core, já completo. */
    estado: async () =>
      completar(estadoSchema.parse(JSON.parse(await readFile(join(pasta, 'core.json'), 'utf8')))),
    saldo: async (conta = 'atlas') =>
      contaCoreSchema.parse(
        (await chamar('GET', '/core/v1/contas/' + conta, { cabecalhos: padrao })).corpo,
      ).saldo,
  }
}
type Core = Awaited<ReturnType<typeof montar>>

const transferencia = {
  origem: 'atlas',
  destino: 'nova-rota',
  valorCentavos: 300,
  descricao: 'Entrega',
}
const ajuste = { conta: 'atlas', tipo: 'credito', valorCentavos: 500, motivo: 'Correção' }
const ATLAS = 24_893_015
/** TEF da rota nova (T-0a). Dados fictícios. */
const tefNova = {
  canal: 'TEF',
  destino: {
    banco: '999',
    agencia: '0001',
    numero: '2-3',
    tipoConta: 'corrente',
    nome: 'Empresa Fictícia Ltda',
    documento: '11222333000181',
  },
  valorCentavos: 300,
  data: '2026-12-23',
  finalidade: 'Entrega',
}
/** Rotas da TEF que o servidor só reconhece, sem efeito, até T-A1, T-A2 e T-C1. */
const rotasTefPendentes = [
  'contas.transferencias.criar',
  'contas.transferencias.listar',
  'contas.transferencias.titular',
  'contas.transferencias.obter',
  'contas.transferencias.cancelar',
  'admin.contas.transferencias.listar',
  'admin.agendados.executar',
] as const

/** Cobrança da onda 1 (COB-K1). Dados fictícios. */
const pagadorCobranca = {
  nome: 'Comercial Horizonte',
  documento: '52998224725',
  email: 'financeiro@horizonte.example',
  cep: '01310-100',
  endereco: 'Rua das Palmeiras, 100',
}
const encargosCobranca = { jurosPbMes: 100, multaPb: 200, descontoPb: 0 }
const emitirCobranca = {
  tipo: 'simples',
  pagador: { tipo: 'cadastrado', id: 'p-1' },
  boletos: [
    {
      cedenteId: 'ced-1',
      valorCentavos: 15_000,
      vencimento: '2027-01-30',
      descricao: 'Mensalidade',
      encargos: encargosCobranca,
    },
  ],
}
const salvarPagadorCobranca = { dados: { ...pagadorCobranca, telefone: '(11) 91234-5678' } }
/**
 * Rotas da cobrança que o servidor só reconhece, sem efeito (cai no `404 nao_encontrado` final,
 * sem `case`), até o COB-BASE e as frentes C, D e E. O COB-BASE troca isto pelo desvio real.
 */
const chamadasCobrancaPendentes = {
  'cobranca.cedentes': (core: Core) => core.ler('/contas/atlas/cobranca/cedentes'),
} as const satisfies Record<string, (core: Core) => Promise<{ status: number; corpo: unknown }>>
const rotasCobrancaPendentes = Object.keys(chamadasCobrancaPendentes)
/** Carteira (COB-E2): atendida pelo roteador, com teste próprio em `test/cobranca-carteira.test.ts`. */
const chamadasCobrancaCarteira = {
  'cobranca.boletos.listar': (core: Core) =>
    core.ler('/contas/atlas/cobranca/boletos?status=vencido&pagina=1'),
  'cobranca.boletos.obter': (core: Core) => core.ler('/contas/atlas/cobranca/boletos/b-1'),
  'cobranca.resumo': (core: Core) => core.ler('/contas/atlas/cobranca/resumo?periodo=30'),
} as const satisfies Record<string, (core: Core) => Promise<{ status: number; corpo: unknown }>>
const rotasCobrancaCarteira = Object.keys(chamadasCobrancaCarteira)

/**
 * Pix, chaves, consulta e simulação do DICT (PX-K0). Dados fictícios. Rotas que o servidor só
 * reconhece, sem efeito (cai no `404 nao_encontrado` final, sem `case`), até o PX-BASE e o PX-A1.
 */
const chamadasPixPendentes = {
  'pix.chaves.listar': (core: Core) => core.ler('/contas/atlas/pix/chaves'),
  'pix.chaves.cadastrar': (core: Core) =>
    core.escrever('/contas/atlas/pix/chaves', { tipo: 'aleatoria' }),
  'pix.chaves.posse': (core: Core) =>
    core.escrever('/contas/atlas/pix/chaves/k-1/posse', { codigo: '123456' }),
  'pix.chaves.posse.reenviar': (core: Core) =>
    core.escrever('/contas/atlas/pix/chaves/k-1/posse/reenvio', {}),
  'pix.chaves.excluir': (core: Core) => core.escrever('/contas/atlas/pix/chaves/k-1/exclusao', {}),
  'pix.consultas.criar': (core: Core) =>
    core.escrever('/contas/atlas/pix/consultas', { via: 'chave', chave: 'pix@banco.example' }),
  'admin.sim.dict.chaves.salvar': (core: Core) =>
    core.escrever('/admin/sim/dict/chaves', {
      valor: 'pix@banco.example',
      tipo: 'email',
      ispb: '99999999',
      instituicao: 'Banco Fictício',
      agencia: '0001',
      numero: '12345',
      tipoConta: 'corrente',
      nome: 'Empresa Fictícia',
      documento: '11222333000181',
    }),
} as const satisfies Record<string, (core: Core) => Promise<{ status: number; corpo: unknown }>>
const rotasPixPendentes = Object.keys(chamadasPixPendentes)

/** R-07, R-08: saldo = soma dos lançamentos; versão = quantidade; operação e parceiro somam zero. */
async function conferirRazao(core: Core) {
  const estado = await core.estado()
  const contas = [...estado.contas, ...estado.internas]
  for (const conta of contas) {
    const itens = estado.lancamentos.filter((item) => item.conta === conta.id)
    expect(conta.saldo, conta.id).toBe(itens.reduce((soma, item) => soma + item.valor, 0))
    expect(conta.versao, conta.id).toBe(itens.length)
  }
  for (const parceiro of estado.parceiros)
    expect(
      contas
        .filter((conta) => conta.parceiro === parceiro.id)
        .reduce((soma, conta) => soma + conta.saldo, 0),
    ).toBe(0)
  for (const operacao of estado.operacoes)
    expect(
      estado.lancamentos
        .filter((item) => item.operacao === operacao.id)
        .reduce((s, i) => s + i.valor, 0),
      operacao.id,
    ).toBe(0)
  return estado
}

function erro(corpo: unknown, codigo: CodigoErroCore) {
  const dados = erroCoreSchema.parse(corpo)
  expect(dados.erro).toBe(codigo)
  return dados
}

test('T-01 a T-03 · valor com fração, zero, negativo ou acima do inteiro seguro: 400 e nada gravado', async () => {
  const core = await montar()
  for (const valorCentavos of [10.5, 0, -1, 9007199254740992]) {
    const r = await core.escrever('/transferencias', { ...transferencia, valorCentavos })
    expect(r.status).toBe(400)
    const dados = erro(r.corpo, 'entrada_invalida')
    expect(dados.detalhes?.[0].campo).toBe('valorCentavos')
    expect(JSON.stringify(dados)).not.toContain('9007199254740992')
  }
  expect(await core.saldo()).toBe(ATLAS)
  expect((await core.estado()).operacoes.filter((item) => item.tipo === 'transferencia')).toEqual(
    [],
  )
})

test('T-04 · crédito acima do inteiro seguro: 422 saldo_invalido e o saldo não muda', async () => {
  const core = await montar({
    estado: (estado) => void (estado.contas[0].saldo = 9007199254740990),
  })
  const r = await core.escrever('/admin/ajustes', { ...ajuste, valorCentavos: 10 })
  expect(r.status).toBe(422)
  erro(r.corpo, 'saldo_invalido')
  expect(await core.saldo()).toBe(9007199254740990)
})

test('T-08, T-10 · transferência vira uma operação com duas partidas, saldo_apos e versão', async () => {
  const core = await montar()
  const r = await core.escrever('/transferencias', transferencia)
  expect(r.status).toBe(201)
  const operacao = operacaoCoreSchema.parse(r.corpo.operacao)
  expect(r.corpo.id).toBe(operacao.id)
  expect(operacao.tipo).toBe('transferencia')
  expect(operacao.estornoDe).toBeNull()
  expect(operacao.lancamentos.map((item) => [item.conta, item.valor, item.saldoApos])).toEqual([
    ['atlas', -300, ATLAS - 300],
    ['nova-rota', 300, 108_241_790 + 300],
  ])
  expect(operacao.lancamentos.reduce((soma, item) => soma + item.valor, 0)).toBe(0)
  const antes = (await core.estado()).contas.map((conta) => conta.versao)
  expect(antes).toEqual([4, 4, 3])
  const extrato = lancamentoCoreSchema
    .array()
    .parse((await core.ler('/contas/atlas/lancamentos')).corpo)
  expect(extrato[0]).toMatchObject({ valor: -300, saldoApos: ATLAS - 300, operacao: operacao.id })
  await conferirRazao(core)
})

test('T-09 · ajuste a crédito tem contrapartida na conta interna e a soma do parceiro continua zero', async () => {
  const core = await montar()
  const r = await core.escrever('/admin/ajustes', ajuste)
  expect(r.status).toBe(201)
  const lancamento = lancamentoCoreSchema.parse(r.corpo)
  expect(lancamento).toMatchObject({ conta: 'atlas', valor: 500, saldoApos: ATLAS + 500 })
  const estado = await conferirRazao(core)
  const interna = estado.internas.find((conta) => conta.id === 'interna:demo:ajustes')
  expect(interna?.saldo).toBe(-500)
  expect(estado.lancamentos.filter((item) => item.operacao === lancamento.operacao)).toHaveLength(2)
  // A conta interna nunca aparece para o IB nem na lista administrativa.
  expect((await core.ler('/contas/interna:demo:ajustes')).status).toBe(404)
  const contas = (await core.ler('/admin/contas')).corpo as { id: string }[]
  expect(contas.map((conta) => conta.id)).toEqual(['atlas', 'nova-rota', 'atelie-verde'])
})

test('T-10 · compensação de boleto usa a conta interna de cobrança', async () => {
  const core = await montar()
  const boleto = (
    (await core.ler('/admin/boletos?status=aberto')).corpo as {
      id: string
      valorCentavos: number
    }[]
  )[0]
  const r = await core.escrever('/admin/boletos/' + boleto.id + '/compensar', {})
  expect(r.status).toBe(200)
  const estado = await conferirRazao(core)
  expect(estado.internas.find((conta) => conta.id === 'interna:demo:cobranca')?.saldo).toBe(
    -boleto.valorCentavos,
  )
  expect(estado.operacoes.at(-1)?.tipo).toBe('compensacao_boleto')
})

test('T-11 · saldo insuficiente: 422, nada gravado, recusa guardada e na trilha', async () => {
  const core = await montar()
  const corpo = { ...transferencia, valorCentavos: ATLAS + 1 }
  const r = await core.escrever('/transferencias', corpo, 'K-recusa')
  expect(r.status).toBe(422)
  erro(r.corpo, 'saldo_insuficiente')
  const estado = await conferirRazao(core)
  expect(estado.operacoes.filter((item) => item.tipo === 'transferencia')).toEqual([])
  expect(estado.trilha.map((linha) => linha.acao)).toEqual(['operacao.recusar'])
  expect(estado.idempotencia).toHaveLength(1)
})

test('T-13 a T-15 · estorno devolve os lançamentos com o sinal trocado, uma vez só', async () => {
  const core = await montar()
  const original = (await core.escrever('/transferencias', transferencia)).corpo.id as string
  const r = await core.escrever('/admin/estornos', {
    operacao: original,
    motivo: 'Erro do cliente',
  })
  expect(r.status).toBe(201)
  const estorno = operacaoCoreSchema.parse(r.corpo)
  expect(estorno).toMatchObject({ tipo: 'estorno', estornoDe: original })
  expect(estorno.lancamentos.map((item) => [item.conta, item.valor])).toEqual([
    ['atlas', 300],
    ['nova-rota', -300],
  ])
  expect(await core.saldo()).toBe(ATLAS)
  const estado = await conferirRazao(core)
  expect(
    estado.lancamentos.filter((item) => item.operacao === original).map((i) => i.valor),
  ).toEqual([300, -300])
  expect(estado.trilha.map((linha) => linha.acao)).toEqual([
    'operacao.efetivar',
    'operacao.estornar',
  ])
  const outra = await core.escrever('/admin/estornos', { operacao: original, motivo: 'De novo' })
  expect(outra.status).toBe(409)
  erro(outra.corpo, 'ja_estornada')
  const deEstorno = await core.escrever('/admin/estornos', {
    operacao: estorno.id,
    motivo: 'Estorno',
  })
  expect(deEstorno.status).toBe(422)
  erro(deEstorno.corpo, 'estorno_invalido')
  const ausente = await core.escrever('/admin/estornos', {
    operacao: 'nao-existe',
    motivo: 'Teste',
  })
  expect(ausente.status).toBe(404)
  erro(ausente.corpo, 'operacao_inexistente')
})

test('T-16 · estorno que deixaria a conta negativa: 422 saldo_insuficiente e nada gravado', async () => {
  const core = await montar()
  const original = (
    await core.escrever('/transferencias', { ...transferencia, destino: 'atelie-verde' })
  ).corpo.id as string
  const gasto = {
    origem: 'atelie-verde',
    destino: 'atlas',
    valorCentavos: 1_820_460 + 300,
    descricao: 'Gasto',
  }
  expect((await core.escrever('/transferencias', gasto)).status).toBe(201)
  expect(await core.saldo('atelie-verde')).toBe(0)
  const antes = (await core.estado()).operacoes.length
  const r = await core.escrever('/admin/estornos', { operacao: original, motivo: 'Teste' })
  expect(r.status).toBe(422)
  erro(r.corpo, 'saldo_insuficiente')
  expect((await core.estado()).operacoes).toHaveLength(antes)
  await conferirRazao(core)
})

test('T-17 · conta de outro parceiro responde igual a conta inventada', async () => {
  const core = await montar({
    estado: (estado) => {
      estado.parceiros = [{ id: 'demo' }, { id: 'outro' }]
      estado.configuracoes?.push(configuracaoInicial('outro'))
      estado.contas.push({
        id: 'conta-c',
        agencia: '0001',
        numero: '9-9',
        titular: 'C',
        saldo: 5000,
        parceiro: 'outro',
      } as never)
    },
  })
  const real = await core.escrever('/transferencias', { ...transferencia, destino: 'conta-c' })
  const inventada = await core.escrever('/transferencias', {
    ...transferencia,
    destino: 'fantasma',
  })
  expect(real.status).toBe(404)
  const { requisicao: _a, ...a } = erro(real.corpo, 'conta_inexistente')
  const { requisicao: _b, ...b } = erro(inventada.corpo, 'conta_inexistente')
  expect(a).toEqual(b)
  expect((await core.ler('/contas/conta-c')).status).toBe(404)
  expect(await core.saldo()).toBe(ATLAS)
})

test('T-18 · a data contábil é a de São Paulo, não a de UTC', async () => {
  const core = await montar({ agora: new Date('2027-01-01T02:30:00Z') })
  const r = await core.escrever('/transferencias', transferencia)
  expect(r.corpo.operacao.dataContabil).toBe('2026-12-31')
  expect(r.corpo.operacao.efetivadaEm).toBe('2027-01-01T02:30:00.000Z')
  expect(r.corpo.operacao.lancamentos[0]).toMatchObject({
    data: '2026-12-31',
    dataContabil: '2026-12-31',
  })
})

test('T-19 · a mesma chave devolve a mesma resposta, sem lançar de novo', async () => {
  const core = await montar()
  const primeira = await core.escrever('/transferencias', transferencia, 'K1')
  const segunda = await core.escrever('/transferencias', transferencia, 'K1')
  expect(primeira.status).toBe(201)
  expect(primeira.cabecalhos.get('idempotent-replayed')).toBeNull()
  expect(segunda.status).toBe(201)
  expect(segunda.cabecalhos.get('idempotent-replayed')).toBe('true')
  expect(segunda.corpo).toEqual(primeira.corpo)
  const estado = await core.estado()
  expect(estado.operacoes.filter((item) => item.tipo === 'transferencia')).toHaveLength(1)
  expect(await core.saldo()).toBe(ATLAS - 300)
})

test('T-20, T-21 · chave com outro pedido ou outro ator: 409 chave_em_uso', async () => {
  const core = await montar()
  await core.escrever('/transferencias', transferencia, 'K1')
  const outroValor = await core.escrever(
    '/transferencias',
    { ...transferencia, valorCentavos: 400 },
    'K1',
  )
  expect(outroValor.status).toBe(409)
  erro(outroValor.corpo, 'chave_em_uso')
  const outroAtor = await core.escrever('/transferencias', transferencia, 'K1', {
    'X-Ator': 'operador:bia',
  })
  expect(outroAtor.status).toBe(409)
  erro(outroAtor.corpo, 'chave_em_uso')
  expect(await core.saldo()).toBe(ATLAS - 300)
})

test('T-22 · a mesma chave em rotas diferentes não colide', async () => {
  const core = await montar()
  expect((await core.escrever('/transferencias', transferencia, 'K1')).status).toBe(201)
  expect((await core.escrever('/admin/ajustes', ajuste, 'K1')).status).toBe(201)
  expect(await core.saldo()).toBe(ATLAS - 300 + 500)
})

test('T-23 · dois pedidos iguais ao mesmo tempo geram uma operação só', async () => {
  const core = await montar()
  const [a, b] = await Promise.all([
    core.escrever('/transferencias', transferencia, 'K1'),
    core.escrever('/transferencias', transferencia, 'K1'),
  ])
  expect([a.status, b.status]).toEqual([201, 201])
  expect(a.corpo).toEqual(b.corpo)
  expect(
    (await core.estado()).operacoes.filter((item) => item.tipo === 'transferencia'),
  ).toHaveLength(1)
})

test('T-24 · erro de negócio fica guardado com a chave; chave nova executa', async () => {
  const core = await montar()
  const grande = { ...transferencia, valorCentavos: ATLAS + 1 }
  expect((await core.escrever('/transferencias', grande, 'K1')).status).toBe(422)
  await core.escrever('/admin/ajustes', { ...ajuste, valorCentavos: 1000 })
  const repetida = await core.escrever('/transferencias', grande, 'K1')
  expect(repetida.status).toBe(422)
  expect(repetida.cabecalhos.get('idempotent-replayed')).toBe('true')
  erro(repetida.corpo, 'saldo_insuficiente')
  expect((await core.escrever('/transferencias', grande, 'K2')).status).toBe(201)
})

test('T-25 · falha 503 não fica guardada: a repetição com a mesma chave executa', async () => {
  let falhas = 1
  const core = await montar({
    envolver: (repo) => ({
      ...repo,
      doParceiro: (id) => {
        const dono = repo.doParceiro(id)
        return {
          ...dono,
          transferir: (entrada, contexto) => {
            if (falhas-- > 0) throw new ErroCore('tente_novamente')
            return dono.transferir(entrada, contexto)
          },
        }
      },
    }),
  })
  const r = await core.escrever('/transferencias', transferencia, 'K1')
  expect(r.status).toBe(503)
  expect(r.cabecalhos.get('retry-after')).toBe('1')
  erro(r.corpo, 'tente_novamente')
  expect((await core.escrever('/transferencias', transferencia, 'K1')).status).toBe(201)
  expect(core.logs.find((linha) => linha.status === 503)?.nivel).toBe('aviso')
})

test('T-26, T-27 · sem chave: 400 idempotencia_ausente; chave do corpo diferente da do cabeçalho: 400', async () => {
  const core = await montar()
  for (const caminho of ['/transferencias', '/admin/ajustes', '/admin/estornos']) {
    const corpo =
      caminho === '/transferencias'
        ? transferencia
        : caminho === '/admin/ajustes'
          ? ajuste
          : { operacao: 'x', motivo: 'y' }
    const r = await core.chamar('POST', '/core/v1' + caminho, {
      corpo,
      cabecalhos: { 'X-Parceiro': 'demo', 'X-Ator': 'operador:ana' },
    })
    expect(r.status).toBe(400)
    erro(r.corpo, 'idempotencia_ausente')
  }
  const dupla = await core.escrever(
    '/transferencias',
    { ...transferencia, idempotencia: 'K1' },
    'K2',
  )
  expect(dupla.status).toBe(400)
  erro(dupla.corpo, 'entrada_invalida')
  const igual = await core.escrever(
    '/transferencias',
    { ...transferencia, idempotencia: 'K3' },
    'K3',
  )
  expect(igual.status).toBe(201)
  expect(igual.corpo.transferencia.idempotencia).toBe('K3')
  expect(await core.saldo()).toBe(ATLAS - 300)
})

test('T-28 · espaços nas pontas não mudam o pedido', async () => {
  const core = await montar()
  const a = await core.escrever(
    '/transferencias',
    { ...transferencia, descricao: '  Entrega ' },
    'K1',
  )
  const b = await core.escrever('/transferencias', transferencia, 'K1')
  expect(b.status).toBe(201)
  expect(b.cabecalhos.get('idempotent-replayed')).toBe('true')
  expect(b.corpo).toEqual(a.corpo)
})

test('T-33, T-34 · todo erro tem o formato do contrato e o 500 não vaza detalhe', async () => {
  const core = await montar({
    envolver: (repo) => ({
      ...repo,
      doParceiro: (id) => ({
        ...repo.doParceiro(id),
        conta: () => {
          throw new Error('falha em SELECT * FROM core.conta')
        },
      }),
    }),
  })
  const comum = await core.ler('/contas/ausente/lancamentos?de=ontem', {
    'X-Requisicao': 'req-abc.1',
  })
  expect(comum.status).toBe(400)
  expect(erroCoreSchema.parse(comum.corpo).requisicao).toBe('req-abc.1')
  expect(comum.cabecalhos.get('x-requisicao')).toBe('req-abc.1')
  const gerada = await core.ler('/rota/que/nao/existe')
  expect(gerada.status).toBe(404)
  expect(gerada.corpo.requisicao).toBe(gerada.cabecalhos.get('x-requisicao'))
  const r = await core.ler('/contas/atlas', { 'X-Requisicao': 'req-500' })
  expect(r.status).toBe(500)
  expect(r.corpo).toEqual({
    erro: 'erro_interno',
    mensagem: 'Falha ao acessar as contas.',
    requisicao: 'req-500',
  })
  const linha = core.logs.find((item) => item.requisicao === 'req-500')
  expect(linha).toMatchObject({
    nivel: 'erro',
    status: 500,
    rota: '/core/v1/contas/:conta',
    metodo: 'GET',
  })
  expect(linha?.pilha).toContain('SELECT')
  expect(JSON.stringify(r.corpo)).not.toMatch(/SELECT|core\.conta|at /)
})

test('T-35 · sem token ou com token errado: 401 com o mesmo corpo', async () => {
  const core = await montar({
    autenticacao: 'exigir',
    tokens: { bff: ['token-do-bff'], retaguarda: ['token-da-retaguarda'] },
  })
  const sem = await core.ler('/contas/atlas')
  const errado = await core.ler('/contas/atlas', { Authorization: 'Bearer outro-token' })
  expect([sem.status, errado.status]).toEqual([401, 401])
  const { requisicao: _a, ...a } = erro(sem.corpo, 'nao_autenticado')
  const { requisicao: _b, ...b } = erro(errado.corpo, 'nao_autenticado')
  expect(a).toEqual(b)
  expect((await core.ler('/contas/atlas', { Authorization: 'Bearer token-do-bff' })).status).toBe(
    200,
  )
  const semAtor = await core.chamar('POST', '/core/v1/transferencias', {
    corpo: transferencia,
    cabecalhos: {
      Authorization: 'Bearer token-do-bff',
      'X-Parceiro': 'demo',
      'Idempotency-Key': 'K1',
    },
  })
  expect(semAtor.status).toBe(401)
})

test('T-36 · token do BFF dos clientes em rota admin: 401 e trilha seguranca.recusa', async () => {
  const core = await montar({
    autenticacao: 'exigir',
    tokens: { bff: ['token-do-bff'], retaguarda: ['token-ret'] },
  })
  const r = await core.escrever('/admin/ajustes', ajuste, 'K1', {
    Authorization: 'Bearer token-do-bff',
  })
  expect(r.status).toBe(401)
  erro(r.corpo, 'nao_autenticado')
  const trilha = await core.repo.trilha()
  expect(trilha).toHaveLength(1)
  expect(trilha[0]).toMatchObject({ acao: 'seguranca.recusa', ator: 'operador:ana' })
  expect(JSON.stringify(trilha)).not.toContain('token-do-bff')
  const ok = await core.escrever('/admin/ajustes', ajuste, 'K2', {
    Authorization: 'Bearer token-ret',
  })
  expect(ok.status).toBe(201)
})

test('T-37 · a retaguarda lê dado de cliente só com motivo, e o acesso vai para a trilha', async () => {
  const core = await montar({
    autenticacao: 'exigir',
    tokens: { bff: ['token-do-bff'], retaguarda: ['token-ret'] },
  })
  const retaguarda = { Authorization: 'Bearer token-ret' }
  const sem = await core.ler('/contas/atlas/lancamentos', retaguarda)
  expect(sem.status).toBe(400)
  erro(sem.corpo, 'entrada_invalida')
  const motivo = 'Análise de fraude nº 42'
  const com = await core.ler('/contas/atlas/lancamentos', {
    ...retaguarda,
    'X-Motivo': encodeURIComponent(motivo),
  })
  expect(com.status).toBe(200)
  const trilha = await core.repo.trilha()
  expect(trilha).toHaveLength(1)
  expect(trilha[0]).toMatchObject({ acao: 'acesso_dado_cliente', motivo, parceiro: 'demo' })
  // O BFF dos clientes não precisa de motivo e a leitura dele não vai para a trilha.
  expect((await core.ler('/contas/atlas', { Authorization: 'Bearer token-do-bff' })).status).toBe(
    200,
  )
  expect(await core.repo.trilha()).toHaveLength(1)
})

test('T-38 · campo de identidade no corpo é recusado', async () => {
  const core = await montar()
  for (const extra of [{ executadoPor: 'x' }, { usuario: 'y' }, { perfil: 'admin' }]) {
    const r = await core.escrever('/transferencias', { ...transferencia, ...extra })
    expect(r.status).toBe(400)
    erro(r.corpo, 'entrada_invalida')
  }
  expect(await core.saldo()).toBe(ATLAS)
})

test('T-39 · fora de demo, semente e compensação de boleto não existem', async () => {
  const core = await montar({ ambiente: 'homologacao' })
  const semente = await core.escrever('/admin/semente', {})
  const compensar = await core.escrever('/admin/boletos/atlas-000101-2/compensar', {})
  expect([semente.status, compensar.status]).toEqual([404, 404])
  erro(semente.corpo, 'nao_encontrado')
  erro(compensar.corpo, 'nao_encontrado')
  expect((await core.ler('/admin/boletos')).status).toBe(200)
})

test('T-40 · rota ou método fora do registro: 404 nao_encontrado', async () => {
  const core = await montar()
  expect((await core.chamar('GET', '/core/v1/admin/ajustes')).status).toBe(404)
  expect((await core.chamar('POST', '/core/v1/contas/atlas', { corpo: {} })).status).toBe(404)
  expect((await core.chamar('GET', '/core/v2/contas/atlas')).status).toBe(404)
  expect((await core.chamar('GET', '/outra/rota')).status).toBe(404)
  const r = await core.chamar('GET', '/core/v1/admin/contas/../../x')
  expect(r.status).toBe(404)
})

test('T-41 · falha ao gravar a trilha desfaz a transferência inteira', async () => {
  const core = await montar({
    ganchos: {
      antesDeGravar: (linha) => {
        if (linha.acao === 'operacao.efetivar') throw new Error('trilha indisponível')
      },
    },
  })
  const r = await core.escrever('/transferencias', transferencia, 'K1')
  expect(r.status).toBe(500)
  expect(await core.saldo()).toBe(ATLAS)
  const estado = await conferirRazao(core)
  expect(estado.operacoes.filter((item) => item.tipo === 'transferencia')).toEqual([])
  expect(estado.idempotencia).toEqual([])
  const ok = await core.escrever('/transferencias', transferencia, 'K2')
  expect(ok.status).toBe(500)
})

test('T-43, T-44 · trilha, pedido e log técnico não guardam token, corpo nem motivo', async () => {
  const core = await montar({
    autenticacao: 'exigir',
    tokens: { bff: ['segredo-bff-123'], retaguarda: ['segredo-ret-456'] },
  })
  const bff = { Authorization: 'Bearer segredo-bff-123' }
  const ret = { Authorization: 'Bearer segredo-ret-456' }
  await core.escrever(
    '/transferencias',
    { ...transferencia, descricao: 'CORPO-SECRETO-789' },
    'K1',
    bff,
  )
  await core.escrever('/admin/ajustes', { ...ajuste, motivo: 'MOTIVO-NO-CORPO-321' }, 'K2', ret)
  await core.ler('/contas/atlas', { ...ret, 'X-Motivo': 'MOTIVO-DO-CABECALHO-654' })
  await core.escrever('/admin/ajustes', ajuste, 'K3', bff) // 401
  const estado = await core.estado()
  const guardado = JSON.stringify([
    estado.trilha.map((l) => ({ ...l, motivo: undefined })),
    estado.operacoes.map((o) => o.pedido),
  ])
  expect(guardado).not.toMatch(/segredo-|authorization|bearer|cpf|senha|token/i)
  const log = JSON.stringify(core.logs)
  expect(core.logs.length).toBeGreaterThanOrEqual(4)
  expect(log).not.toMatch(/segredo-|CORPO-SECRETO|MOTIVO-|authorization|bearer/i)
  for (const linha of core.logs)
    expect(
      Object.keys(linha).every((c) =>
        [
          'quando',
          'nivel',
          'requisicao',
          'parceiro',
          'metodo',
          'rota',
          'status',
          'ms',
          'erro',
          'pilha',
          'apelido',
          'avisos',
        ].includes(c),
      ),
    ).toBe(true)
})

test('T-45 a T-47, T-50 · configuração: trava de versão, produto, limite e schema', async () => {
  const core = await montar()
  const caminho = '/admin/parceiros/demo/configuracao'
  const v1 = (await core.ler(caminho)).corpo
  expect(v1.versao).toBe(1)
  const v2 = await core.escrever(caminho, { versaoAtual: 1, dados: v1.dados, motivo: 'Revisão' })
  expect(v2.status).toBe(201)
  const v3 = await core.escrever(caminho, {
    versaoAtual: 2,
    dados: { ...v1.dados, limites: { valorMaximoOperacaoCentavos: 100000 } },
    motivo: 'Limite menor',
  })
  expect(v3.corpo).toMatchObject({ versao: 3, criadoPor: 'operador:ana', parceiro: 'demo' })
  const velho = await core.escrever(caminho, {
    versaoAtual: 2,
    dados: v1.dados,
    motivo: 'Atrasado',
  })
  expect(velho.status).toBe(409)
  erro(velho.corpo, 'conflito_versao')
  expect((await core.ler(caminho)).corpo.versao).toBe(3)
  // T-47: o limite vale na transferência.
  const acima = await core.escrever('/transferencias', { ...transferencia, valorCentavos: 100001 })
  expect(acima.status).toBe(422)
  erro(acima.corpo, 'valor_acima_do_limite')
  expect(
    (await core.escrever('/transferencias', { ...transferencia, valorCentavos: 100000 })).status,
  ).toBe(201)
  // T-46: produto desligado.
  const semProduto = await core.escrever(caminho, {
    versaoAtual: 3,
    dados: { ...v3.corpo.dados, produtos: ['extrato'] },
    motivo: 'Sem transferência',
  })
  expect(semProduto.status).toBe(201)
  const recusada = await core.escrever('/transferencias', transferencia)
  expect(recusada.status).toBe(403)
  erro(recusada.corpo, 'produto_indisponivel')
  expect(await core.saldo()).toBe(ATLAS - 100000)
  // T-50: campo desconhecido e canais vazios.
  for (const dados of [
    { ...v1.dados, extra: 1 },
    { ...v1.dados, canais: [] },
  ]) {
    const r = await core.escrever(caminho, { versaoAtual: 4, dados, motivo: 'Teste' })
    expect(r.status).toBe(400)
    erro(r.corpo, 'entrada_invalida')
  }
  const trilha = (await core.estado()).trilha.filter(
    (linha) => linha.acao === 'parceiro.configuracao.alterar',
  )
  expect(trilha.map((linha) => linha.depois)).toEqual([
    { versao: 2 },
    { versao: 3, limites: { valorMaximoOperacaoCentavos: 100000 } },
    { versao: 4, produtos: ['extrato'] },
  ])
  expect(trilha[1].antes).toMatchObject({ versao: 2 })
})

test('T-48, T-49 · parceiro sem configuração ou suspenso: 404 para o cliente, a retaguarda continua lendo', async () => {
  const core = await montar({
    autenticacao: 'exigir',
    tokens: { bff: ['token-do-bff'], retaguarda: ['token-ret'] },
    estado: (estado) => {
      estado.parceiros = [
        { id: 'demo' },
        { id: 'sem-config' },
        { id: 'suspenso', situacao: 'suspenso' },
      ]
      estado.configuracoes?.push(configuracaoInicial('suspenso'))
      estado.contas.push({
        id: 'susp-1',
        agencia: '0001',
        numero: '1-1',
        titular: 'S',
        saldo: 0,
        parceiro: 'suspenso',
      } as never)
    },
  })
  const bff = { Authorization: 'Bearer token-do-bff' }
  for (const parceiro of ['sem-config', 'suspenso', 'inexistente']) {
    const r = await core.ler('/contas/susp-1', { ...bff, 'X-Parceiro': parceiro })
    expect(r.status).toBe(404)
    erro(r.corpo, 'parceiro_indisponivel')
  }
  const retaguarda = {
    Authorization: 'Bearer token-ret',
    'X-Parceiro': 'suspenso',
    'X-Motivo': encodeURIComponent('Atendimento'),
  }
  const r = await core.ler('/contas/susp-1', retaguarda)
  expect(r.status).toBe(200)
  expect(contaCoreSchema.parse(r.corpo).id).toBe('susp-1')
})

test('T-52 · toda rota do registro responde no formato do seu contrato', async () => {
  const core = await montar()
  const estado = await core.ler('/admin/parceiros/demo/configuracao')
  let operacao = ''
  let outra = ''
  let empresa = ''
  let pedido = ''
  let conta = ''
  const quem = (ator: string) => ({ 'X-Ator': ator })
  let cedente = ''
  let pagador = ''
  const master = 'vinculo:master-atlas'
  let cobrancaDaAtlas: Core | undefined
  const comMasterDaAtlas = async () =>
    (cobrancaDaAtlas ??= await montar({
      estado: (semente) => {
        semente.vinculosMaster = [
          {
            id: 'master-atlas',
            parceiro: 'demo',
            conta: 'atlas',
            pessoa: master,
            nome: 'Maria Fictícia',
            perfil: 'master',
            poderes: ['consultar'],
            vinculadoPor: 'operador:ana',
            vinculadoEm: '2026-12-23T12:00:00.000Z',
          },
        ]
      },
    }))
  const exemplos: Record<IdRotaCore, () => Promise<{ status: number; corpo: unknown }>> = {
    // Pendentes até o COB-BASE e as frentes C, D e E (COB-K1 só publica o contrato).
    ...(Object.fromEntries(
      Object.entries(chamadasCobrancaPendentes).map(([id, chamada]) => [id, () => chamada(core)]),
    ) as unknown as Record<
      keyof typeof chamadasCobrancaPendentes,
      () => Promise<{ status: number; corpo: unknown }>
    >),
    ...(Object.fromEntries(
      Object.entries(chamadasCobrancaCarteira).map(([id, chamada]) => [id, () => chamada(core)]),
    ) as unknown as Record<
      keyof typeof chamadasCobrancaCarteira,
      () => Promise<{ status: number; corpo: unknown }>
    >),
    // Pendentes até o PX-BASE e o PX-A1 (PX-K0 só publica o contrato).
    ...(Object.fromEntries(
      Object.entries(chamadasPixPendentes).map(([id, chamada]) => [id, () => chamada(core)]),
    ) as unknown as Record<
      keyof typeof chamadasPixPendentes,
      () => Promise<{ status: number; corpo: unknown }>
    >),
    // Emitir (COB-D2) tem efeito: o formato da resposta é conferido em `test/cobranca-emissao.test.ts`.
    'cobranca.boletos.emitir': () =>
      core.escrever('/contas/atlas/cobranca/boletos', emitirCobranca),
    'contas.obter': () => core.ler('/contas/atlas'),
    'contas.lancamentos': () => core.ler('/contas/atlas/lancamentos?de=2000-01-01'),
    // Pendentes até as frentes A e B entregarem o código (C-0 só publica o contrato).
    'contas.saldo': () => core.ler('/contas/atlas/saldo'),
    'contas.extrato': () => core.ler('/contas/atlas/extrato'),
    'contas.lancamento': () => core.ler('/contas/atlas/lancamentos/inexistente'),
    // Pendentes até T-A1, T-A2 e T-C1 (T-0a só publica o contrato da TEF).
    'contas.transferencias.criar': () => core.escrever('/contas/atlas/transferencias', tefNova),
    'contas.transferencias.listar': () => core.ler('/contas/atlas/transferencias'),
    'contas.transferencias.titular': () =>
      core.ler('/contas/atlas/transferencias/titular?agencia=0001&numero=1'),
    'contas.transferencias.obter': () => core.ler('/contas/atlas/transferencias/t-1'),
    'contas.transferencias.cancelar': () =>
      core.escrever('/contas/atlas/transferencias/t-1/cancelamento', {}),
    'admin.contas.transferencias.listar': () => core.ler('/admin/contas/atlas/transferencias'),
    'admin.agendados.executar': () => core.escrever('/admin/agendados/executar', {}),
    'transferencias.criar': async () => {
      const r = await core.escrever('/transferencias', transferencia)
      operacao = r.corpo.id
      return r
    },
    'estornos.criar': () => core.escrever('/estornos', { operacao, motivo: 'Teste' }),
    'admin.contas.listar': () => core.ler('/admin/contas'),
    'admin.ajustes.criar': async () => {
      const r = await core.escrever('/admin/ajustes', ajuste)
      outra = r.corpo.operacao
      return r
    },
    'admin.boletos.listar': () => core.ler('/admin/boletos?status=aberto'),
    'admin.boletos.compensar': () => core.escrever('/admin/boletos/atlas-000101-2/compensar', {}),
    'admin.estornos.criar': () =>
      core.escrever('/admin/estornos', { operacao: outra, motivo: 'Teste' }),
    // Cadastro da cobrança (COB-C1 e COB-C2). As rotas do IB pedem o Master vinculado à conta: um
    // segundo Core, com o vínculo do Master da Atlas, atende essas.
    'admin.cobranca.cedentes.criar': async () => {
      const r = await core.escrever('/admin/contas/atlas/cedentes', {
        nome: 'Atlas Comércio',
        documento: '11222333000181',
        codigoCedente: '123456',
        motivo: 'Cadastro inicial',
      })
      cedente = r.corpo.id
      return r
    },
    'admin.cobranca.cedentes.situacao': () =>
      core.escrever('/admin/contas/atlas/cedentes/' + cedente + '/situacao', {
        situacao: 'inativo',
      }),
    'cobranca.pagadores.listar': async () =>
      (await comMasterDaAtlas()).ler(
        '/contas/atlas/cobranca/pagadores?busca=Horizonte',
        quem(master),
      ),
    'cobranca.pagadores.criar': async () => {
      const r = await (
        await comMasterDaAtlas()
      ).escrever('/contas/atlas/cobranca/pagadores', salvarPagadorCobranca, undefined, quem(master))
      pagador = r.corpo.id
      return r
    },
    'cobranca.pagadores.atualizar': async () =>
      (await comMasterDaAtlas()).escrever(
        '/contas/atlas/cobranca/pagadores/' + pagador + '/atualizacao',
        salvarPagadorCobranca,
        undefined,
        quem(master),
      ),
    'cobranca.grupos.listar': async () =>
      (await comMasterDaAtlas()).ler('/contas/atlas/cobranca/grupos-de-pagadores', quem(master)),
    'cobranca.grupos.criar': async () =>
      (await comMasterDaAtlas()).escrever(
        '/contas/atlas/cobranca/grupos-de-pagadores',
        { nome: 'Clientes' },
        undefined,
        quem(master),
      ),
    'cobranca.grupos.adicionar': async () =>
      (await comMasterDaAtlas()).escrever(
        '/contas/atlas/cobranca/grupos-de-pagadores/Clientes/pagadores',
        { ids: [pagador] },
        undefined,
        quem(master),
      ),
    'admin.parceiros.configuracao.obter': () => core.ler('/admin/parceiros/demo/configuracao'),
    'admin.parceiros.configuracao.criar': () =>
      core.escrever('/admin/parceiros/demo/configuracao', {
        versaoAtual: 1,
        dados: estado.corpo.dados,
        motivo: 'Teste',
      }),
    'admin.semente.restaurar': () => core.escrever('/admin/semente', {}),
    'saude.obter': () => core.ler('/saude'),
    'openapi.obter': () => core.chamar('GET', '/core/v1/openapi.json'),
    'admin.parceiros.habilitar': () =>
      core.escrever('/admin/parceiros/demo/habilitacao', { motivo: 'Teste' }),
    'admin.empresas.cadastrar': async () => {
      const r = await core.escrever('/admin/empresas', {
        cnpj: '11222333000181',
        razaoSocial: 'Padaria Fictícia Ltda',
        responsavel: 'Maria Fictícia',
        endereco: 'Rua Fictícia, 1',
      })
      empresa = r.corpo.id
      return r
    },
    'admin.empresas.obter': () => core.ler('/admin/empresas/' + empresa),
    'admin.empresas.verificar': () =>
      core.escrever(
        '/admin/empresas/' + empresa + '/verificacao',
        { resultado: 'validada', motivo: 'Teste' },
        undefined,
        quem('operador:valida'),
      ),
    'admin.empresas.abertura': async () => {
      const r = await core.escrever(
        '/admin/empresas/' + empresa + '/abertura-conta',
        {},
        undefined,
        quem('operador:pede'),
      )
      pedido = r.corpo.pedido
      return r
    },
    'admin.pedidos.obter': () => core.ler('/admin/pedidos-abertura/' + pedido),
    'admin.pedidos.aprovar': async () => {
      const r = await core.escrever(
        '/admin/pedidos-abertura/' + pedido + '/aprovacao',
        { motivo: 'Teste' },
        undefined,
        quem('operador:aprova'),
      )
      conta = r.corpo.conta?.id
      return r
    },
    'admin.contas.master.vincular': () =>
      core.escrever(
        '/admin/contas/' + conta + '/master',
        { pessoa: 'vinculo:master-teste', nome: 'Maria Fictícia' },
        undefined,
        quem('operador:vincula'),
      ),
    'admin.contas.liberar': () =>
      core.escrever(
        '/admin/contas/' + conta + '/liberacao',
        { motivo: 'Teste' },
        undefined,
        quem('operador:libera'),
      ),
  }
  expect(Object.keys(exemplos).sort()).toEqual(rotasCoreV1.map((rota) => rota.id).sort())
  const pendentes = new Set<string>([
    'contas.saldo',
    'contas.extrato',
    'contas.lancamento',
    'cobranca.boletos.emitir', // sem massa de cobrança aqui; ver `test/cobranca-emissao.test.ts`
    ...rotasTefPendentes,
    ...rotasCobrancaPendentes,
    ...rotasCobrancaCarteira,
    ...rotasPixPendentes,
  ])
  for (const rota of rotasCoreV1) {
    if (pendentes.has(rota.id)) continue
    const r = await exemplos[rota.id]()
    expect(r.status, rota.id).toBe(rota.status)
    expect(rota.resposta.safeParse(r.corpo).success, rota.id).toBe(true)
  }
})

test('T-0a · as rotas da TEF são reconhecidas e não têm efeito: 404, sem tocar saldo nem trilha', async () => {
  const core = await montar()
  expect(await core.saldo()).toBe(ATLAS) // a leitura cria o arquivo do core
  const antes = await core.estado()
  const chamadas = [
    () => core.escrever('/contas/atlas/transferencias', tefNova),
    () => core.ler('/contas/atlas/transferencias'),
    () => core.ler('/contas/atlas/transferencias/titular?agencia=0001&numero=1'),
    () => core.ler('/contas/atlas/transferencias/t-1'),
    () => core.escrever('/contas/atlas/transferencias/t-1/cancelamento', {}),
    () => core.ler('/admin/contas/atlas/transferencias'),
    () => core.escrever('/admin/agendados/executar', { tentativa: 2 }),
  ]
  expect(chamadas).toHaveLength(rotasTefPendentes.length)
  for (const chamada of chamadas) erro((await chamada()).corpo, 'nao_encontrado')
  const depois = await core.estado()
  expect(depois.lancamentos).toEqual(antes.lancamentos)
  expect(depois.operacoes).toEqual(antes.operacoes)
  expect(depois.trilha).toEqual(antes.trilha)
  expect(await core.saldo()).toBe(ATLAS)
})

test('COB-K1 · as rotas da cobrança da onda 1 são reconhecidas e não têm efeito: 404, sem tocar saldo nem trilha', async () => {
  const core = await montar()
  expect(await core.saldo()).toBe(ATLAS) // a leitura cria o arquivo do core
  const antes = await core.estado()
  const rotas = rotasCoreV1.filter((rota) => rotasCobrancaPendentes.includes(rota.id))
  expect(rotas).toHaveLength(Object.keys(chamadasCobrancaPendentes).length)
  for (const [id, chamada] of Object.entries(chamadasCobrancaPendentes)) {
    const r = await chamada(core)
    expect(r.status, id).toBe(404)
    erro(r.corpo, 'nao_encontrado')
  }
  const depois = await core.estado()
  expect(depois.lancamentos).toEqual(antes.lancamentos)
  expect(depois.operacoes).toEqual(antes.operacoes)
  expect(depois.trilha).toEqual(antes.trilha)
  expect(await core.saldo()).toBe(ATLAS)
})

test('PX-K0 · as rotas de chave, consulta e simulação do Pix são reconhecidas e não têm efeito: 404, sem tocar saldo nem trilha', async () => {
  const core = await montar()
  expect(await core.saldo()).toBe(ATLAS) // a leitura cria o arquivo do core
  const antes = await core.estado()
  const rotas = rotasCoreV1.filter((rota) => rotasPixPendentes.includes(rota.id))
  expect(rotas).toHaveLength(7)
  for (const [id, chamada] of Object.entries(chamadasPixPendentes)) {
    const r = await chamada(core)
    expect(r.status, id).toBe(404)
    erro(r.corpo, 'nao_encontrado')
  }
  const depois = await core.estado()
  expect(depois.lancamentos).toEqual(antes.lancamentos)
  expect(depois.operacoes).toEqual(antes.operacoes)
  expect(depois.trilha).toEqual(antes.trilha)
  expect(await core.saldo()).toBe(ATLAS)
})

test('T-55 · o apelido sem versão responde como a v1, mantendo o 200 das escritas antigas', async () => {
  const core = await montar()
  const v1 = await core.chamar('GET', '/core/v1/contas/atlas')
  const apelido = await core.chamar('GET', '/core/contas/atlas')
  expect(apelido.status).toBe(200)
  expect(apelido.corpo).toEqual(v1.corpo)
  const antigo = await core.chamar('POST', '/core/transferencias', {
    corpo: { ...transferencia, idempotencia: 'K1' },
  })
  expect(antigo.status).toBe(200)
  const repetido = await core.chamar('POST', '/core/transferencias', {
    corpo: { ...transferencia, idempotencia: 'K1' },
  })
  expect(repetido.status).toBe(200)
  expect(repetido.corpo).toEqual(antigo.corpo)
  const nova = await core.escrever('/transferencias', transferencia)
  expect(nova.status).toBe(201)
  expect(core.logs.filter((linha) => linha.apelido).map((linha) => linha.rota)).toEqual([
    '/core/v1/contas/:conta',
    '/core/v1/transferencias',
    '/core/v1/transferencias',
  ])
  expect(core.logs[0].avisos).toContain('sem_token')
})

test('saúde e OpenAPI respondem sem token, e o OpenAPI não pede parceiro', async () => {
  const core = await montar({
    autenticacao: 'exigir',
    tokens: { bff: ['token-do-bff'], retaguarda: [] },
  })
  const doc = await core.chamar('GET', '/core/v1/openapi.json')
  expect(doc.status).toBe(200)
  expect(doc.corpo.openapi).toMatch(/^3\.1/)
  const saude = await core.ler('/saude', { Authorization: 'Bearer token-do-bff' })
  expect(saude.corpo).toEqual({ ok: true, banco: 'ok', commit: null })
  expect(saudeCoreSchema.safeParse(saude.corpo).success).toBe(true)
})

test('saúde devolve só os 7 primeiros caracteres do commit publicado e exige token', async () => {
  vi.stubEnv('RENDER_GIT_COMMIT', 'ABCDEF0123456789abcdef0123456789abcdef01')
  try {
    const core = await montar({
      autenticacao: 'exigir',
      tokens: { bff: ['token-do-bff'], retaguarda: [] },
    })
    const saude = await core.ler('/saude', { Authorization: 'Bearer token-do-bff' })
    expect(saude.corpo).toEqual({ ok: true, banco: 'ok', commit: 'abcdef0' })
    expect((await core.ler('/saude')).status).toBe(401)
    vi.stubEnv('RENDER_GIT_COMMIT', 'não é um commit')
    const invalido = await core.ler('/saude', { Authorization: 'Bearer token-do-bff' })
    expect(invalido.corpo.commit).toBeNull()
  } finally {
    vi.unstubAllEnvs()
  }
})

test('toda rota que o Core atende está no contrato publicado (e no OpenAPI)', async () => {
  // O Core só roteia o que está em `rotasCoreV1`; o `switch` do servidor não pode ter caso sem rota.
  const fonte = await readFile(new URL('./servidor.ts', import.meta.url), 'utf8')
  const atendidas = [...fonte.matchAll(/^\s+case '([a-z.]+)':/gm)].map((achado) => achado[1])
  const publicadas = rotasCoreV1.map((rota) => rota.id)
  expect(atendidas.filter((id) => !publicadas.includes(id as never))).toEqual([])
  // As da cobrança e do Pix não têm `case`: são atendidas pelas frentes (`cobranca/<frente>/rotas.ts`,
  // pelo roteador) ou só reconhecidas, até a frente entregar o código.
  const dasFrentes = Object.keys(await carregarRotasDasFrentes())
  expect(
    publicadas.filter(
      (id) =>
        !atendidas.includes(id) &&
        !dasFrentes.includes(id) &&
        !rotasCobrancaPendentes.includes(id) &&
        !rotasCobrancaCarteira.includes(id) &&
        id !== 'cobranca.boletos.emitir' && // atendida pelo desvio do roteador (COB-D2)
        !rotasPixPendentes.includes(id),
    ),
  ).toEqual([])
  const core = await montar()
  const doc = (await core.chamar('GET', '/core/v1/openapi.json')).corpo
  for (const rota of rotasCoreV1)
    expect(doc.paths[rota.caminho]?.[rota.metodo.toLowerCase()]?.operationId, rota.id).toBe(rota.id)
})

test('arquivo antigo, sem operações nem contas internas, é completado e continua somando zero', async () => {
  const core = await montar({
    estado: (estado) => {
      for (const chave of ['internas', 'operacoes', 'parceiros', 'configuracoes'] as const)
        delete estado[chave]
      estado.lancamentos = estado.lancamentos.map(
        ({ operacao: _o, saldoApos: _s, dataContabil: _d, ...resto }) => resto,
      )
    },
  })
  expect((await core.escrever('/transferencias', transferencia)).status).toBe(201)
  const estado = await core.estado()
  expect(estado.internas.map((conta) => conta.id).sort()).toEqual([
    'interna:demo:abertura',
    'interna:demo:ajustes',
    'interna:demo:cobranca',
  ])
  const contas = [...estado.contas, ...estado.internas]
  expect(contas.reduce((soma, conta) => soma + conta.saldo, 0)).toBe(0)
  expect(estado.contas.map((conta) => conta.versao)).toEqual([4, 4, 3])
})
