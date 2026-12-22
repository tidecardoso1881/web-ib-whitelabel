import { once } from 'node:events'
import { stat } from 'node:fs/promises'
import { join } from 'node:path'
import { afterEach, expect, test } from 'vitest'
import {
  comprovanteCoreSchema,
  contaCoreSchema,
  lancamentoCoreSchema,
} from '@ib/contratos/core-contas'
import {
  completar,
  configuracaoInicial,
  contaArquivoSchema,
  finalidadesInternas,
  novaInterna,
  type ContaArquivo,
  type Estado,
} from './estado.ts'
import type { RepositorioCore } from './repositorio.ts'
import { estadoDaSemente } from './semente.ts'
import { criarServidor } from './servidor.ts'

// Jornada PJ · transferência interna pelas APIs do Core (P134; matriz J-xx do P131, seção 2).
// A mesma lista de casos roda contra o arquivo e contra o Postgres descartável de
// `CORE_TESTE_DATABASE_URL`. Todo pedido passa pelo servidor HTTP do Core, com token e ator, como o BFF
// e a retaguarda fariam. Dinheiro fictício, parceiros de teste.

export const PARCEIRO_AURORA = 'aurora-teste'
export const PARCEIRO_COMETA = 'cometa-teste'
const TOKEN_BFF = 'token-bff-jornada-teste'
const TOKEN_RETAGUARDA = 'token-retaguarda-jornada-teste'
const ATOR_CLIENTE = 'vinculo:master-aurora'
const ATOR_RETAGUARDA = 'operador:qa-jornada'

const CONTA_1 = 'aurora-conta-1'
const CONTA_2 = 'aurora-conta-2'
const CONTA_ABERTURA = 'aurora-conta-abertura'
const CONTA_OUTRO_PARCEIRO = 'cometa-conta-1'

/** Parceiros e contas da jornada, no formato do estado do Core. Todas as contas nascem com saldo zero. */
export function dadosDaJornada(agora: Date) {
  const conta = (
    id: string,
    parceiro: string,
    numero: string,
    titular: string,
    situacao: string,
  ): ContaArquivo =>
    contaArquivoSchema.parse({ id, parceiro, agencia: '0001', numero, titular, saldo: 0, situacao })
  const parceiros = [
    { id: PARCEIRO_AURORA, nome: 'Aurora (teste)', situacao: 'ativo' as const },
    { id: PARCEIRO_COMETA, nome: 'Cometa (teste)', situacao: 'ativo' as const },
  ]
  return {
    parceiros,
    configuracoes: parceiros.map((item) => configuracaoInicial(item.id, agora)),
    contas: [
      conta(CONTA_1, PARCEIRO_AURORA, '70001-1', 'Padaria Fictícia Ltda', 'ativa'),
      conta(CONTA_2, PARCEIRO_AURORA, '70002-2', 'Mercearia Fictícia Ltda', 'ativa'),
      conta(CONTA_ABERTURA, PARCEIRO_AURORA, '70003-3', 'Oficina Fictícia Ltda', 'em_abertura'),
      conta(
        CONTA_OUTRO_PARCEIRO,
        PARCEIRO_COMETA,
        '80001-1',
        'Loja Fictícia de Outro Parceiro',
        'ativa',
      ),
    ],
    internas: parceiros.flatMap((item) =>
      finalidadesInternas.map((finalidade) => novaInterna(item.id, finalidade)),
    ),
  }
}

/** Estado completo do arquivo: a semente do `demo` mais os parceiros e contas da jornada. */
export function estadoDaJornada(agora: Date): Estado {
  const estado = estadoDaSemente(agora)
  const dados = dadosDaJornada(agora)
  estado.parceiros.push(...dados.parceiros)
  estado.configuracoes.push(...dados.configuracoes)
  estado.contas.push(...dados.contas)
  estado.internas.push(...dados.internas)
  return completar(estado)
}

interface Perna {
  conta: string
  valor: number
}

/** Como a suíte obtém o repositório: o arquivo e o Postgres só diferem aqui. */
export interface AmbienteJornada {
  /** Repositório novo, com a semente restaurada e as contas da jornada. */
  iniciar(): Promise<RepositorioCore>
  /** Outro repositório sobre o MESMO armazenamento: é o reinício do processo do Core. */
  reabrir(): RepositorioCore
  /** Pernas de uma operação lidas direto do armazenamento (só o Postgres tem consulta direta). */
  pernasNoArmazenamento?(operacao: string): Promise<Perna[]>
}

const ARQUIVO_PADRAO = join(import.meta.dirname, '../.dados/core.json')
const modificado = async () => (await stat(ARQUIVO_PADRAO).catch(() => null))?.mtimeMs ?? null

export interface Resposta {
  status: number
  corpo: Record<string, unknown>
  repetida: boolean
}
export interface Pedido {
  metodo?: 'GET' | 'POST'
  rota: string
  papel?: 'bff' | 'retaguarda'
  /** Ator do cabeçalho `X-Ator`; sem ele, o ator padrão do papel. */
  ator?: string
  parceiro?: string
  chave?: string
  corpo?: unknown
}

export async function abrirServidor(repo: RepositorioCore) {
  const servidor = criarServidor(repo, {
    autenticacao: 'exigir',
    tokens: { bff: [TOKEN_BFF], retaguarda: [TOKEN_RETAGUARDA] },
    log: () => undefined,
  })
  servidor.listen(0, '127.0.0.1')
  await once(servidor, 'listening')
  const endereco = servidor.address()
  if (!endereco || typeof endereco === 'string') throw new Error('Porta indisponível.')
  const base = 'http://127.0.0.1:' + endereco.port + '/core/v1'
  async function chamar(pedido: Pedido): Promise<Resposta> {
    const papel = pedido.papel ?? 'bff'
    const headers: Record<string, string> = {
      Authorization: 'Bearer ' + (papel === 'bff' ? TOKEN_BFF : TOKEN_RETAGUARDA),
      'X-Parceiro': pedido.parceiro ?? PARCEIRO_AURORA,
      'X-Ator': pedido.ator ?? (papel === 'bff' ? ATOR_CLIENTE : ATOR_RETAGUARDA),
      ...(papel === 'retaguarda' && { 'X-Motivo': 'Conferência da jornada' }),
      ...(pedido.chave && { 'Idempotency-Key': pedido.chave }),
      ...(pedido.corpo !== undefined && { 'Content-Type': 'application/json' }),
    }
    const resposta = await fetch(base + pedido.rota, {
      method: pedido.metodo ?? (pedido.corpo === undefined ? 'GET' : 'POST'),
      headers,
      ...(pedido.corpo !== undefined && { body: JSON.stringify(pedido.corpo) }),
    })
    return {
      status: resposta.status,
      corpo: (await resposta.json()) as Record<string, unknown>,
      repetida: resposta.headers.get('Idempotent-Replayed') === 'true',
    }
  }
  async function fechar() {
    servidor.close()
    await once(servidor, 'close')
  }
  return { chamar, fechar }
}
export type Api = Awaited<ReturnType<typeof abrirServidor>>

export function suiteJornadaTransferencia(ambiente: AmbienteJornada) {
  const abertos: Api[] = []
  // Fecha os servidores abertos pelo caso, passe ou falhe.
  afterEach(async () => {
    for (const api of abertos.splice(0)) await api.fechar().catch(() => undefined)
  })
  async function montar() {
    const repo = await ambiente.iniciar()
    const api = await abrirServidor(repo)
    abertos.push(api)
    return { repo, api }
  }

  /** Saldo e extrato de cada conta, como o cliente os vê pelas rotas de leitura. */
  async function foto(api: Api, contas = [CONTA_1, CONTA_2, CONTA_ABERTURA]) {
    const resultado: Record<string, { saldo: number; extrato: unknown[] }> = {}
    for (const conta of contas) {
      const dados = await api.chamar({ rota: '/contas/' + conta })
      expect(dados.status).toBe(200)
      const extrato = await api.chamar({ rota: '/contas/' + conta + '/lancamentos' })
      expect(extrato.status).toBe(200)
      resultado[conta] = {
        saldo: contaCoreSchema.parse(dados.corpo).saldo,
        extrato: lancamentoCoreSchema.array().parse(extrato.corpo),
      }
    }
    return resultado
  }
  const trilhaDaAurora = async (repo: RepositorioCore) =>
    (await repo.trilha()).filter((linha) => linha.parceiro === PARCEIRO_AURORA)

  const transferencia = (origem: string, destino: string, valorCentavos: number) => ({
    origem,
    destino,
    valorCentavos,
    descricao: 'Transferência QA',
  })
  /** Crédito fictício da retaguarda na conta 1 (J-06): é a partida que dá saldo à jornada. */
  async function creditar(api: Api) {
    const resposta = await api.chamar({
      rota: '/admin/ajustes',
      papel: 'retaguarda',
      chave: 'j06',
      corpo: {
        conta: CONTA_1,
        tipo: 'credito',
        valorCentavos: 100_000,
        motivo: 'Crédito fictício QA',
      },
    })
    expect(resposta.status).toBe(201)
  }
  /** J-07: a primeira transferência interna entre duas contas aptas. */
  const J07 = () => ({
    rota: '/transferencias',
    chave: 'j07',
    corpo: transferencia(CONTA_1, CONTA_2, 25_000),
  })
  async function liquidar(api: Api) {
    await creditar(api)
    const resposta = await api.chamar(J07())
    expect(resposta.status).toBe(201)
    return resposta
  }

  test('J-03 conta ainda não liberada (em_abertura) não movimenta: recusa e nada muda', async () => {
    const { repo, api } = await montar()
    await creditar(api)
    const antes = await foto(api)
    const trilhaAntes = (await trilhaDaAurora(repo)).length
    const recusadas = [
      // Saindo da conta em abertura, entrando nela e o ajuste da retaguarda sobre ela.
      {
        rota: '/transferencias',
        chave: 'j03-a',
        corpo: transferencia(CONTA_ABERTURA, CONTA_2, 100),
      },
      {
        rota: '/transferencias',
        chave: 'j03-b',
        corpo: transferencia(CONTA_1, CONTA_ABERTURA, 100),
      },
      {
        rota: '/admin/ajustes',
        papel: 'retaguarda' as const,
        chave: 'j03-c',
        corpo: { conta: CONTA_ABERTURA, tipo: 'credito', valorCentavos: 100_000, motivo: 'QA' },
      },
    ]
    for (const pedido of recusadas) {
      const resposta = await api.chamar(pedido)
      expect(resposta.status).toBe(422)
      expect(resposta.corpo).toMatchObject({ erro: 'conta_indisponivel' })
    }
    expect(await foto(api)).toEqual(antes)
    expect(antes[CONTA_ABERTURA]).toEqual({ saldo: 0, extrato: [] })
    // As recusas ficam na trilha como recusa; nenhuma virou operação efetivada.
    const novas = (await trilhaDaAurora(repo)).slice(trilhaAntes)
    expect(novas.map((linha) => linha.acao)).toEqual(Array(3).fill('operacao.recusar'))
    // Repetir a chave devolve a mesma recusa, nunca um sucesso.
    const repetida = await api.chamar(recusadas[0])
    expect(repetida).toMatchObject({ status: 422, repetida: true })
    expect(await foto(api)).toEqual(antes)
  })

  test('J-07 transferência liquida com um débito e um crédito, soma zero e ator na trilha', async () => {
    const { repo, api } = await montar()
    await creditar(api)
    const resposta = await api.chamar(J07())
    expect(resposta).toMatchObject({ status: 201, repetida: false })
    const comprovante = comprovanteCoreSchema.parse(resposta.corpo)
    const lancamentos = comprovante.operacao?.lancamentos ?? []
    expect(comprovante.operacao).toMatchObject({ id: comprovante.id, tipo: 'transferencia' })
    expect(lancamentos).toHaveLength(2)
    expect(lancamentos.map((item) => [item.conta, item.valor]).sort()).toEqual([
      [CONTA_1, -25_000],
      [CONTA_2, 25_000],
    ])
    expect(lancamentos.reduce((soma, item) => soma + item.valor, 0)).toBe(0)

    const depois = await foto(api)
    expect(depois[CONTA_1].saldo).toBe(75_000)
    expect(depois[CONTA_2].saldo).toBe(25_000)
    expect(depois[CONTA_ABERTURA].saldo).toBe(0)
    // Extrato dos dois lados: uma linha nova, ligada à operação, e a soma bate com o saldo.
    const extrato1 = depois[CONTA_1].extrato as ReturnType<typeof lancamentoCoreSchema.parse>[]
    const extrato2 = depois[CONTA_2].extrato as ReturnType<typeof lancamentoCoreSchema.parse>[]
    expect(extrato1).toHaveLength(2)
    expect(extrato2).toHaveLength(1)
    expect(extrato1[0]).toMatchObject({
      valor: -25_000,
      saldoApos: 75_000,
      operacao: comprovante.id,
    })
    expect(extrato2[0]).toMatchObject({
      valor: 25_000,
      saldoApos: 25_000,
      operacao: comprovante.id,
    })
    expect(extrato1.reduce((soma, item) => soma + item.valor, 0)).toBe(75_000)
    expect(extrato2.reduce((soma, item) => soma + item.valor, 0)).toBe(25_000)

    // Trilha: a efetivação guarda o ator, a rota e a operação.
    const efetivacoes = (await trilhaDaAurora(repo)).filter(
      (linha) => linha.acao === 'operacao.efetivar' && linha.operacao === comprovante.id,
    )
    expect(efetivacoes).toHaveLength(1)
    expect(efetivacoes[0]).toMatchObject({ ator: ATOR_CLIENTE, parceiro: PARCEIRO_AURORA })

    // No Postgres, a mesma conferência direto nas tabelas: exatamente duas pernas, soma zero.
    const pernas = await ambiente.pernasNoArmazenamento?.(comprovante.id)
    if (pernas) {
      expect(pernas).toHaveLength(2)
      expect(pernas.reduce((soma, item) => soma + item.valor, 0)).toBe(0)
    }
  })

  test('J-08 repetir a chave devolve o mesmo resultado sem lançar de novo; outro valor dá chave_em_uso', async () => {
    const { repo, api } = await montar()
    const original = await liquidar(api)
    const antes = await foto(api)
    const trilhaAntes = await trilhaDaAurora(repo)

    const repetida = await api.chamar(J07())
    expect(repetida).toMatchObject({ status: 201, repetida: true })
    expect(repetida.corpo).toEqual(original.corpo)
    expect(await foto(api)).toEqual(antes)

    const conflito = await api.chamar({
      ...J07(),
      corpo: transferencia(CONTA_1, CONTA_2, 30_000),
    })
    expect(conflito.status).toBe(409)
    expect(conflito.corpo).toMatchObject({ erro: 'chave_em_uso' })
    expect(await foto(api)).toEqual(antes)
    expect(await trilhaDaAurora(repo)).toEqual(trilhaAntes)
  })

  test('J-09 saldo insuficiente recusa com saldo_insuficiente e nada muda', async () => {
    const { repo, api } = await montar()
    await liquidar(api)
    const antes = await foto(api)
    const resposta = await api.chamar({
      rota: '/transferencias',
      chave: 'j09',
      corpo: transferencia(CONTA_2, CONTA_1, 25_001),
    })
    expect(resposta.status).toBe(422)
    expect(resposta.corpo).toMatchObject({ erro: 'saldo_insuficiente' })
    expect(await foto(api)).toEqual(antes)
    expect(antes[CONTA_1].saldo).toBe(75_000)
    expect(antes[CONTA_2].saldo).toBe(25_000)
    const recusas = (await trilhaDaAurora(repo)).filter(
      (linha) => linha.acao === 'operacao.recusar',
    )
    expect(recusas).toHaveLength(1)
    expect(recusas[0]).toMatchObject({ ator: ATOR_CLIENTE, depois: { erro: 'saldo_insuficiente' } })
  })

  test('J-10 conta de outro parceiro é inexistente: nada vaza e nada é gravado', async () => {
    const { api } = await montar()
    await liquidar(api)
    const antes = await foto(api)
    const inexistente = await api.chamar({ rota: '/contas/conta-que-nao-existe' })
    expect(inexistente).toMatchObject({ status: 404, corpo: { erro: 'conta_inexistente' } })

    // (a) o parceiro errado lê a conta 1: a resposta é igual à de uma conta que não existe.
    const leitura = await api.chamar({ rota: '/contas/' + CONTA_1, parceiro: PARCEIRO_COMETA })
    expect(leitura.status).toBe(404)
    expect({ ...leitura.corpo, requisicao: undefined }).toEqual({
      ...inexistente.corpo,
      requisicao: undefined,
    })
    // (b) destino em outro parceiro, e origem em outro parceiro.
    const paraFora = await api.chamar({
      rota: '/transferencias',
      chave: 'j10-b',
      corpo: transferencia(CONTA_1, CONTA_OUTRO_PARCEIRO, 100),
    })
    expect(paraFora).toMatchObject({ status: 404, corpo: { erro: 'conta_inexistente' } })
    const deFora = await api.chamar({
      rota: '/transferencias',
      chave: 'j10-b2',
      parceiro: PARCEIRO_COMETA,
      corpo: transferencia(CONTA_1, CONTA_OUTRO_PARCEIRO, 100),
    })
    expect(deFora).toMatchObject({ status: 404, corpo: { erro: 'conta_inexistente' } })
    // (c) a retaguarda do outro parceiro não enxerga a conta na lista.
    const lista = await api.chamar({
      rota: '/admin/contas',
      papel: 'retaguarda',
      parceiro: PARCEIRO_COMETA,
    })
    expect(lista.status).toBe(200)
    expect(JSON.stringify(lista.corpo)).not.toContain('aurora-')
    expect(JSON.stringify([leitura.corpo, paraFora.corpo, deFora.corpo])).not.toContain('aurora-')

    expect(await foto(api)).toEqual(antes)
    const doOutro = await abrirOutro(api)
    expect(doOutro).toEqual({ saldo: 0, extrato: [] })
  })

  /** Saldo e extrato da conta do outro parceiro, lidos com o cabeçalho dele. */
  async function abrirOutro(api: Api) {
    const dados = await api.chamar({
      rota: '/contas/' + CONTA_OUTRO_PARCEIRO,
      parceiro: PARCEIRO_COMETA,
    })
    const extrato = await api.chamar({
      rota: '/contas/' + CONTA_OUTRO_PARCEIRO + '/lancamentos',
      parceiro: PARCEIRO_COMETA,
    })
    return {
      saldo: contaCoreSchema.parse(dados.corpo).saldo,
      extrato: lancamentoCoreSchema.array().parse(extrato.corpo),
    }
  }

  test('J-11 depois de reiniciar o Core no mesmo armazenamento, saldos, extratos e a chave persistem', async () => {
    const { api } = await montar()
    const original = await liquidar(api)
    await api.chamar({
      rota: '/transferencias',
      chave: 'j09',
      corpo: transferencia(CONTA_2, CONTA_1, 25_001),
    })
    const antes = await foto(api)
    const arquivoAntes = await modificado()
    await api.fechar()
    abertos.splice(abertos.indexOf(api), 1)

    const reaberto = await abrirServidor(ambiente.reabrir())
    abertos.push(reaberto)
    expect(await foto(reaberto)).toEqual(antes)
    const repetida = await reaberto.chamar(J07())
    expect(repetida).toMatchObject({ status: 201, repetida: true })
    expect(repetida.corpo).toEqual(original.corpo)
    const recusaRepetida = await reaberto.chamar({
      rota: '/transferencias',
      chave: 'j09',
      corpo: transferencia(CONTA_2, CONTA_1, 25_001),
    })
    expect(recusaRepetida).toMatchObject({ status: 422, repetida: true })
    expect(await foto(reaberto)).toEqual(antes)
    // O arquivo padrão do Core (`apps/core/.dados/core.json`) não foi tocado por esta jornada.
    if (ambiente.pernasNoArmazenamento) expect(await modificado()).toBe(arquivoAntes)
  })
}
