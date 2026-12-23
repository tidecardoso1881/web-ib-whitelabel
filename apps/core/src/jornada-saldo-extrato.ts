import { once } from 'node:events'
import { afterEach, expect, test } from 'vitest'
import { saldoCoreSchema } from '@ib/contratos/core-contas'
import { aberturaAceitaSchema, empresaSchema, pedidoContaSchema } from './empresa.ts'
import { PARCEIRO_AURORA, PARCEIRO_COMETA } from './jornada-transferencia.ts'
import type { RepositorioCore } from './repositorio.ts'
import { criarServidor } from './servidor.ts'

// Frente B, parte 1 · leitura pelo Master e saldo (B-1, B-2; CC-H04 e CC-H06 da bateria P165).
// A mesma lista de casos roda contra o arquivo e contra o Postgres descartável de
// `CORE_TESTE_DATABASE_URL`. Todo pedido passa pelo servidor HTTP do Core. Dados e dinheiro fictícios.

const TOKEN_BFF = 'token-bff-saldo-teste'
const TOKEN_RETAGUARDA = 'token-retaguarda-saldo-teste'
const OPERADOR = 'operador:qa-saldo'
const MASTER_A = 'vinculo:saldo-master-a'
const MASTER_B = 'vinculo:saldo-master-b'
const CNPJ_A = '11222333000181'
const CNPJ_B = '33444555000106'
const CONTA_EM_ABERTURA_DA_SEMENTE = 'aurora-conta-abertura'
const DIA_1 = new Date('2026-12-20T15:00:00Z')
const DIA_2 = new Date('2026-12-22T15:00:00Z')

export interface AmbienteJornadaSaldo {
  /** Repositório novo, com a massa da jornada (parceiros e contas), lendo o relógio recebido. */
  iniciar(agora: () => Date): Promise<RepositorioCore>
}

interface Chamada {
  rota: string
  metodo?: 'GET' | 'POST'
  papel?: 'bff' | 'retaguarda'
  /** `null` = sem `X-Ator`. Sem informar: o padrão do papel. */
  ator?: string | null
  parceiro?: string
  chave?: string
  corpo?: unknown
  /** Só retaguarda: sem `X-Motivo` quando `false`. */
  motivo?: boolean
}
interface Resposta {
  status: number
  corpo: Record<string, unknown>
}

export function suiteJornadaSaldo(ambiente: AmbienteJornadaSaldo) {
  const fechamentos: Array<() => Promise<void>> = []
  afterEach(async () => {
    for (const fechar of fechamentos.splice(0)) await fechar().catch(() => undefined)
  })

  async function montar() {
    let agora = DIA_1
    const repo = await ambiente.iniciar(() => agora)
    const servidor = criarServidor(repo, {
      autenticacao: 'exigir',
      tokens: { bff: [TOKEN_BFF], retaguarda: [TOKEN_RETAGUARDA] },
      log: () => undefined,
    })
    servidor.listen(0, '127.0.0.1')
    await once(servidor, 'listening')
    const endereco = servidor.address()
    if (!endereco || typeof endereco === 'string') throw new Error('Porta indisponível.')
    fechamentos.push(async () => {
      servidor.close()
      await once(servidor, 'close')
    })
    const base = 'http://127.0.0.1:' + endereco.port + '/core/v1'
    let contador = 0
    async function chamar(pedido: Chamada): Promise<Resposta> {
      const papel = pedido.papel ?? 'bff'
      const ator = pedido.ator === undefined ? OPERADOR : pedido.ator
      const headers: Record<string, string> = {
        Authorization: 'Bearer ' + (papel === 'bff' ? TOKEN_BFF : TOKEN_RETAGUARDA),
        'X-Parceiro': pedido.parceiro ?? PARCEIRO_AURORA,
        ...(ator !== null && { 'X-Ator': ator }),
        ...(papel === 'retaguarda' && pedido.motivo !== false && { 'X-Motivo': 'Conferência QA' }),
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
      }
    }
    const escrever = (rota: string, corpo: unknown, prefixo: string, ator = OPERADOR) =>
      chamar({ rota, corpo, papel: 'retaguarda', ator, chave: prefixo + '-' + ++contador })

    /** Parceiro habilitado (uma vez) e conta nascida de pedido, com Master; liberada se `liberar`. */
    let habilitado = false
    async function abrirConta(cnpj: string, master: string | null, liberar: boolean) {
      if (!habilitado) {
        const r = await escrever(
          '/admin/parceiros/' + PARCEIRO_AURORA + '/habilitacao',
          { motivo: 'Parceiro de teste habilitado' },
          'hab',
        )
        expect(r.status).toBe(201)
        habilitado = true
      }
      const cadastro = await escrever(
        '/admin/empresas',
        {
          cnpj,
          razaoSocial: 'Padaria Fictícia ' + cnpj + ' Ltda',
          responsavel: 'Maria',
          endereco: 'Rua 1',
        },
        'cad',
      )
      const empresa = empresaSchema.parse(cadastro.corpo)
      await escrever(
        '/admin/empresas/' + empresa.id + '/verificacao',
        { resultado: 'validada', motivo: 'Validação fictícia QA' },
        'ver',
      )
      const aceita = aberturaAceitaSchema.parse(
        (await escrever('/admin/empresas/' + empresa.id + '/abertura-conta', {}, 'abr')).corpo,
      )
      const aprovada = pedidoContaSchema.parse(
        (
          await escrever(
            '/admin/pedidos-abertura/' + aceita.pedido + '/aprovacao',
            { motivo: 'Documentos conferidos' },
            'apr',
          )
        ).corpo,
      )
      const conta = aprovada.conta!.id
      if (master) {
        const v = await escrever(
          '/admin/contas/' + conta + '/master',
          { pessoa: master, nome: 'Maria Fictícia' },
          'mst',
        )
        expect(v.status).toBe(201)
      }
      if (liberar) {
        const l = await escrever(
          '/admin/contas/' + conta + '/liberacao',
          { motivo: 'Poderes do Master conferidos' },
          'lib',
        )
        expect(l.status).toBe(201)
      }
      return conta
    }
    const ajustar = (conta: string, tipo: 'credito' | 'debito', valorCentavos: number) =>
      escrever('/admin/ajustes', { conta, tipo, valorCentavos, motivo: 'Ajuste fictício QA' }, 'aj')
    const saldoDoMaster = (conta: string, master: string, consulta = '') =>
      chamar({ rota: '/contas/' + conta + '/saldo' + consulta, ator: master })
    const somaDosLancamentos = async (conta: string) => {
      const r = await chamar({ rota: '/contas/' + conta + '/lancamentos', papel: 'retaguarda' })
      const itens = r.corpo as unknown as Array<{ valor: number }>
      return itens.reduce((soma, item) => soma + item.valor, 0)
    }
    return {
      chamar,
      abrirConta,
      ajustar,
      saldoDoMaster,
      somaDosLancamentos,
      virarODia: () => {
        agora = DIA_2
      },
    }
  }

  /** Corpo de erro sem o id da requisição, para comparar duas recusas. */
  const semRequisicao = (r: Resposta) => ({
    status: r.status,
    corpo: { ...r.corpo, requisicao: undefined },
  })

  test('a · o Master vinculado lê contábil, bloqueado e disponível, e o contábil é a soma dos lançamentos', async () => {
    const t = await montar()
    const conta = await t.abrirConta(CNPJ_A, MASTER_A, true)
    expect((await t.saldoDoMaster(conta, MASTER_A)).corpo).toEqual({
      conta,
      saldo: 0,
      bloqueado: 0,
      disponivel: 0,
      em: null,
    })
    expect((await t.ajustar(conta, 'credito', 10_000)).status).toBe(201)
    expect((await t.ajustar(conta, 'debito', 2_500)).status).toBe(201)
    const lido = await t.saldoDoMaster(conta, MASTER_A)
    expect(lido.status).toBe(200)
    expect(saldoCoreSchema.parse(lido.corpo)).toEqual({
      conta,
      saldo: 7_500,
      bloqueado: 0,
      disponivel: 7_500,
      em: null,
    })
    expect(await t.somaDosLancamentos(conta)).toBe(7_500)
  })

  test('b · conta de outro Master, de outro parceiro, sem X-Ator, sem vínculo, em abertura ou inexistente: o mesmo 404', async () => {
    const t = await montar()
    const contaA = await t.abrirConta(CNPJ_A, MASTER_A, true)
    await t.abrirConta(CNPJ_B, MASTER_B, true)
    const emAbertura = await t.abrirConta('44555666000130', 'vinculo:saldo-master-abertura', false)
    await t.ajustar(contaA, 'credito', 5_000)

    const referencia = semRequisicao(
      await t.chamar({ rota: '/contas/qa-nao-existe/saldo', ator: MASTER_A }),
    )
    expect(referencia).toMatchObject({ status: 404, corpo: { erro: 'conta_inexistente' } })

    const recusas = {
      outroMaster: await t.saldoDoMaster(contaA, MASTER_B),
      semVinculo: await t.saldoDoMaster(contaA, 'vinculo:saldo-ninguem'),
      semAtor: await t.chamar({ rota: '/contas/' + contaA + '/saldo', ator: null }),
      outroParceiro: await t.chamar({
        rota: '/contas/' + contaA + '/saldo',
        ator: MASTER_A,
        parceiro: PARCEIRO_COMETA,
      }),
      emAberturaDaSemente: await t.saldoDoMaster(CONTA_EM_ABERTURA_DA_SEMENTE, MASTER_A),
      emAberturaComMaster: await t.saldoDoMaster(emAbertura, 'vinculo:saldo-master-abertura'),
    }
    for (const [nome, recusa] of Object.entries(recusas)) {
      expect(semRequisicao(recusa), nome).toEqual(referencia)
      const texto = JSON.stringify(recusa.corpo)
      expect(texto, nome).not.toContain(contaA)
      expect(texto, nome).not.toContain('5000')
    }
    // `em` no futuro numa conta que o leitor não vê continua 404: a existência não vaza.
    expect(semRequisicao(await t.saldoDoMaster(contaA, MASTER_B, '?em=2030-01-01'))).toEqual(
      referencia,
    )
  })

  test('b · a retaguarda lê a conta em abertura (controle positivo) e precisa do motivo', async () => {
    const t = await montar()
    const r = await t.chamar({
      rota: '/contas/' + CONTA_EM_ABERTURA_DA_SEMENTE + '/saldo',
      papel: 'retaguarda',
    })
    expect(r.status).toBe(200)
    expect(saldoCoreSchema.parse(r.corpo)).toMatchObject({ saldo: 0, bloqueado: 0, disponivel: 0 })
    const semMotivo = await t.chamar({
      rota: '/contas/' + CONTA_EM_ABERTURA_DA_SEMENTE + '/saldo',
      papel: 'retaguarda',
      motivo: false,
    })
    expect(semMotivo).toMatchObject({ status: 400, corpo: { erro: 'entrada_invalida' } })
  })

  test('c · em no futuro é 400; em no passado traz o saldo do último lançamento até a data', async () => {
    const t = await montar()
    const conta = await t.abrirConta(CNPJ_A, MASTER_A, true)
    await t.ajustar(conta, 'credito', 10_000) // 2026-12-20
    t.virarODia()
    const debito = await t.ajustar(conta, 'debito', 2_500) // 2026-12-22
    expect(debito, JSON.stringify(debito)).toMatchObject({ status: 201 })
    const em = async (data: string) => t.saldoDoMaster(conta, MASTER_A, '?em=' + data)

    expect((await em('2026-12-19')).corpo).toMatchObject({ saldo: 0, em: '2026-12-19' })
    expect((await em('2026-12-20')).corpo).toMatchObject({ saldo: 10_000, em: '2026-12-20' })
    expect((await em('2026-12-21')).corpo).toMatchObject({ saldo: 10_000 })
    // Bloqueado e disponível são sempre os de agora (C-07).
    expect((await em('2026-12-22')).corpo).toMatchObject({
      saldo: 7_500,
      bloqueado: 0,
      disponivel: 7_500,
    })
    expect((await t.saldoDoMaster(conta, MASTER_A)).corpo).toMatchObject({ saldo: 7_500, em: null })

    const futuro = await em('2026-12-23')
    expect(futuro).toMatchObject({ status: 400, corpo: { erro: 'entrada_invalida' } })
    expect(JSON.stringify(futuro.corpo)).not.toContain(conta)
    for (const lixo of ['?em=22/12/2026', '?em=2026-13-40', '?outro=1', '?em=']) {
      expect((await t.saldoDoMaster(conta, MASTER_A, lixo)).status, lixo).toBe(400)
    }
  })

  test('d · débitos concorrentes: o saldo lido depois bate com a soma dos lançamentos', async () => {
    const t = await montar()
    const conta = await t.abrirConta(CNPJ_A, MASTER_A, true)
    await t.ajustar(conta, 'credito', 10_000)
    const respostas = await Promise.all(
      Array.from({ length: 14 }, () => t.ajustar(conta, 'debito', 1_000)),
    )
    const aceitos = respostas.filter((r) => r.status === 201).length
    expect(aceitos).toBe(10)
    expect(respostas.filter((r) => r.status === 422)).toHaveLength(4)
    const lido = await t.saldoDoMaster(conta, MASTER_A)
    expect(lido.corpo).toMatchObject({ saldo: 0, bloqueado: 0, disponivel: 0 })
    expect(await t.somaDosLancamentos(conta)).toBe(0)
  })
}
