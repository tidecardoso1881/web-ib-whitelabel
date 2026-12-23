import { once } from 'node:events'
import { afterEach, expect, test } from 'vitest'
import {
  lancamentoExtratoCoreSchema,
  paginaExtratoCoreSchema,
  saldoCoreSchema,
  type LancamentoExtratoCore,
} from '@ib/contratos/core-contas'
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

/** Montagem comum às suítes: servidor HTTP do Core sobre o repositório do ambiente. */
function prepararJornada(ambiente: AmbienteJornadaSaldo) {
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

  return { montar }
}

/** Corpo de erro sem o id da requisição, para comparar duas recusas. */
const semRequisicao = (r: Resposta) => ({
  status: r.status,
  corpo: { ...r.corpo, requisicao: undefined },
})

export function suiteJornadaSaldo(ambiente: AmbienteJornadaSaldo) {
  const { montar } = prepararJornada(ambiente)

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

// Frente B, parte 2 · extrato e lançamento (B-3, B-4; CC-H08, CC-H09 e CC-H10 da bateria P165).
export function suiteJornadaExtrato(ambiente: AmbienteJornadaSaldo) {
  const { montar } = prepararJornada(ambiente)

  async function montarComContas() {
    const t = await montar()
    const contaA = await t.abrirConta(CNPJ_A, MASTER_A, true)
    const extrato = (conta: string, ator: string, consulta = '') =>
      t.chamar({ rota: '/contas/' + conta + '/extrato' + consulta, ator })
    const lancamento = (conta: string, id: string, ator: string) =>
      t.chamar({ rota: '/contas/' + conta + '/lancamentos/' + encodeURIComponent(id), ator })
    /** Todas as páginas, repetindo o `ateVersao` da primeira (P-10). */
    async function paginas(conta: string, ator: string, consulta: string, tamanho: number) {
      const itens: LancamentoExtratoCore[] = []
      const primeira = await extrato(conta, ator, '?tamanho=' + tamanho + consulta)
      expect(primeira.status, JSON.stringify(primeira.corpo)).toBe(200)
      const topo = paginaExtratoCoreSchema.parse(primeira.corpo)
      itens.push(...topo.itens)
      for (let n = 2; itens.length < topo.total; n++) {
        const r = await extrato(
          conta,
          ator,
          '?tamanho=' + tamanho + '&pagina=' + n + '&ateVersao=' + topo.ateVersao + consulta,
        )
        itens.push(...paginaExtratoCoreSchema.parse(r.corpo).itens)
      }
      return { topo, itens }
    }
    return { ...t, contaA, extrato, lancamento, paginas }
  }

  test('a · paginar com lançamento novo no meio não repete nem perde nenhum, pelo ateVersao', async () => {
    const t = await montarComContas()
    for (let n = 1; n <= 25; n++) await t.ajustar(t.contaA, 'credito', 1_000 + n)
    const primeira = paginaExtratoCoreSchema.parse(
      (await t.extrato(t.contaA, MASTER_A, '?tamanho=10')).corpo,
    )
    expect(primeira).toMatchObject({ total: 25, pagina: 1, tamanho: 10, ateVersao: 25 })
    expect(primeira.itens).toHaveLength(10)
    // Entra um lançamento novo entre a página 1 e a página 2.
    expect((await t.ajustar(t.contaA, 'credito', 99_999)).status).toBe(201)
    const corte = '&ateVersao=' + primeira.ateVersao
    const segunda = paginaExtratoCoreSchema.parse(
      (await t.extrato(t.contaA, MASTER_A, '?tamanho=10&pagina=2' + corte)).corpo,
    )
    const terceira = paginaExtratoCoreSchema.parse(
      (await t.extrato(t.contaA, MASTER_A, '?tamanho=10&pagina=3' + corte)).corpo,
    )
    expect([segunda.itens.length, terceira.itens.length]).toEqual([10, 5])
    expect(segunda.total).toBe(25)
    const todos = [...primeira.itens, ...segunda.itens, ...terceira.itens]
    expect(new Set(todos.map((item) => item.id)).size).toBe(25)
    expect(todos.map((item) => item.valor)).toEqual(Array.from({ length: 25 }, (_, n) => 1_025 - n))
    // Consulta nova (sem corte): o lançamento novo aparece, em primeiro.
    const nova = paginaExtratoCoreSchema.parse((await t.extrato(t.contaA, MASTER_A)).corpo)
    expect(nova).toMatchObject({ total: 26, tamanho: 20, ateVersao: 26 })
    expect(nova.itens).toHaveLength(20)
    expect(nova.itens[0].valor).toBe(99_999)
  })

  test('f · sem datas vêm os últimos 30 dias; acima de 366 dias é 400', async () => {
    const t = await montarComContas()
    await t.ajustar(t.contaA, 'credito', 10_000) // 2026-12-20
    t.virarODia()
    await t.ajustar(t.contaA, 'debito', 2_500) // 2026-12-22
    const padrao = paginaExtratoCoreSchema.parse((await t.extrato(t.contaA, MASTER_A)).corpo)
    expect(padrao).toMatchObject({ de: '2026-11-23', ate: '2026-12-22', total: 2 })
    const um = (consulta: string) => t.extrato(t.contaA, MASTER_A, consulta)
    expect((await um('?de=2025-12-22')).status).toBe(200) // 366 dias com as duas pontas
    for (const consulta of ['?de=2025-12-21', '?de=2020-01-01', '?ate=2026-12-22&de=2025-12-21']) {
      const r = await um(consulta)
      expect(r, consulta).toMatchObject({ status: 400, corpo: { erro: 'entrada_invalida' } })
      expect(JSON.stringify(r.corpo)).not.toContain(t.contaA)
    }
    const lixos = [
      '?de=ontem',
      '?de=2026-12-22&ate=2026-12-01',
      '?pagina=0',
      '?tamanho=101',
      '?ateVersao=-1',
      '?canais=Xis',
      '?movimento=lixo',
      '?minCentavos=9&maxCentavos=1',
      '?outro=1',
    ]
    for (const lixo of lixos) expect((await um(lixo)).status, lixo).toBe(400)
    // Sem lançamento no período a página vem vazia e coerente.
    const vazio = paginaExtratoCoreSchema.parse((await um('?de=2026-01-01&ate=2026-01-31')).corpo)
    expect(vazio).toMatchObject({
      total: 0,
      itens: [],
      entradas: 0,
      saidas: 0,
      saldoInicial: 0,
      saldoFinal: 0,
    })
  })

  test('f · ate no futuro vira hoje; o erro de período aponta o campo de', async () => {
    const t = await montarComContas()
    await t.ajustar(t.contaA, 'credito', 10_000) // 2026-12-20 (hoje no começo do teste)
    const futuro = paginaExtratoCoreSchema.parse(
      (await t.extrato(t.contaA, MASTER_A, '?ate=2099-01-01')).corpo,
    )
    expect(futuro).toMatchObject({ de: '2026-11-21', ate: '2026-12-20', total: 1 })
    const comDe = paginaExtratoCoreSchema.parse(
      (await t.extrato(t.contaA, MASTER_A, '?de=2026-12-01&ate=2099-01-01')).corpo,
    )
    expect(comDe).toMatchObject({ de: '2026-12-01', ate: '2026-12-20' })
    const so = await t.extrato(t.contaA, MASTER_A, '?de=2020-01-01')
    expect(so.corpo).toMatchObject({ erro: 'entrada_invalida', detalhes: [{ campo: 'de' }] })
  })

  test('b · filtros de data, canal, tipo, movimento e valor vêm do banco e os totais batem com os itens', async () => {
    const t = await montarComContas()
    const contaB = await t.abrirConta(CNPJ_B, MASTER_B, true)
    await t.ajustar(t.contaA, 'credito', 100_000) // dia 1
    await t.ajustar(t.contaA, 'debito', 2_500)
    await t.ajustar(t.contaA, 'credito', 700)
    const tef = await t.chamar({
      rota: '/transferencias',
      ator: MASTER_A,
      chave: 'tef-extrato-1',
      corpo: {
        origem: t.contaA,
        destino: contaB,
        valorCentavos: 30_000,
        descricao: 'Fornecedor QA',
      },
    })
    expect(tef.status, JSON.stringify(tef.corpo)).toBe(201)
    t.virarODia()
    await t.ajustar(t.contaA, 'debito', 4_000) // dia 2

    const todos = await t.paginas(t.contaA, MASTER_A, '', 2)
    expect(todos.topo.total).toBe(5)
    const casos: Array<[string, (i: LancamentoExtratoCore) => boolean]> = [
      ['', () => true],
      ['&canais=TEF', (i) => i.canal === 'TEF'],
      ['&canais=TEF,Crédito', () => true],
      ['&canais=Pix', () => false],
      ['&tipo=' + encodeURIComponent('Ajuste a débito'), (i) => i.tipo === 'Ajuste a débito'],
      ['&movimento=entradas', (i) => i.valor > 0],
      ['&movimento=saidas', (i) => i.valor < 0],
      ['&minCentavos=2500', (i) => Math.abs(i.valor) >= 2_500],
      ['&maxCentavos=4000', (i) => Math.abs(i.valor) <= 4_000],
      ['&minCentavos=2500&maxCentavos=4000', (i) => [2_500, 4_000].includes(Math.abs(i.valor))],
      ['&de=2026-12-22', (i) => i.dataContabil >= '2026-12-22'],
      ['&ate=2026-12-21', (i) => i.dataContabil <= '2026-12-21'],
      // `tipo` sem diferenciar maiúsculas e `q` sem acento e sem maiúsculas, em `tipo` e `contraparte`.
      ['&tipo=' + encodeURIComponent('AJUSTE A DÉBITO'), (i) => i.tipo === 'Ajuste a débito'],
      ['&tipo=' + encodeURIComponent('ajuste a debito'), (i) => i.tipo === 'Ajuste a débito'],
      ['&q=administracao', (i) => i.contraparte === 'Administração'],
      ['&q=' + encodeURIComponent('ADMINISTRAÇÃO'), (i) => i.contraparte === 'Administração'],
      ['&q=' + encodeURIComponent('A DEBITO'), (i) => i.tipo === 'Ajuste a débito'],
      ['&q=fornecedor', () => false], // a descrição não entra na busca
      ['&q=' + encodeURIComponent('%'), () => false],
      ['&movimento=saidas&canais=TEF&de=2026-12-20', (i) => i.valor < 0 && i.canal === 'TEF'],
    ]
    for (const [consulta, regra] of casos) {
      const r = await t.paginas(t.contaA, MASTER_A, consulta, 2)
      const esperados = todos.itens.filter(regra)
      expect(
        r.itens.map((i) => i.id),
        consulta,
      ).toEqual(esperados.map((i) => i.id))
      expect(r.topo.total, consulta).toBe(esperados.length)
      expect(r.topo.entradas, consulta).toBe(
        esperados.reduce((soma, i) => soma + Math.max(i.valor, 0), 0),
      )
      expect(r.topo.saidas, consulta).toBe(
        esperados.reduce((soma, i) => soma + Math.max(-i.valor, 0), 0),
      )
    }
    // Saldos do período são da conta, sem os outros filtros (C-14).
    const dia2 = paginaExtratoCoreSchema.parse(
      (await t.extrato(t.contaA, MASTER_A, '?de=2026-12-22&canais=TEF')).corpo,
    )
    expect(dia2).toMatchObject({ total: 0, saldoInicial: 68_200, saldoFinal: 64_200 })
    const dia1 = paginaExtratoCoreSchema.parse(
      (await t.extrato(t.contaA, MASTER_A, '?de=2026-12-20&ate=2026-12-21')).corpo,
    )
    expect(dia1).toMatchObject({
      total: 4,
      entradas: 100_700,
      saidas: 32_500,
      saldoInicial: 0,
      saldoFinal: 68_200,
    })
    expect(todos.itens[0].saldoApos).toBe(64_200)
    expect(await t.somaDosLancamentos(t.contaA)).toBe(64_200)
  })

  test('c · um lançamento da conta vem com os campos do C-0; de outra conta é lancamento_inexistente', async () => {
    const t = await montarComContas()
    const contaB = await t.abrirConta(CNPJ_B, MASTER_B, true)
    await t.ajustar(t.contaA, 'credito', 5_000)
    await t.ajustar(contaB, 'credito', 8_000)
    const doA = (await t.paginas(t.contaA, MASTER_A, '', 5)).itens
    const doB = (await t.paginas(contaB, MASTER_B, '', 5)).itens
    expect(doA).toHaveLength(1)
    const lido = await t.lancamento(t.contaA, doA[0].id, MASTER_A)
    expect(lido.status).toBe(200)
    expect(lancamentoExtratoCoreSchema.parse(lido.corpo)).toEqual(doA[0])
    expect(lido.corpo).toMatchObject({
      conta: t.contaA,
      valor: 5_000,
      saldoApos: 5_000,
      status: 'efetivado',
    })

    const referencia = semRequisicao(await t.lancamento(t.contaA, 'qa-nao-existe', MASTER_A))
    expect(referencia).toMatchObject({ status: 404, corpo: { erro: 'lancamento_inexistente' } })
    const deOutraConta = await t.lancamento(t.contaA, doB[0].id, MASTER_A)
    expect(semRequisicao(deOutraConta)).toEqual(referencia)
    expect(JSON.stringify(deOutraConta.corpo)).not.toContain('8000')
    // Outro parceiro: a conta nem aparece.
    const outroParceiro = await t.chamar({
      rota: '/contas/' + t.contaA + '/lancamentos/' + doA[0].id,
      ator: MASTER_A,
      parceiro: PARCEIRO_COMETA,
    })
    expect(outroParceiro).toMatchObject({ status: 404, corpo: { erro: 'conta_inexistente' } })
    expect(JSON.stringify(outroParceiro.corpo)).not.toContain(doA[0].id)
  })

  test('d · outro Master, outro parceiro, sem X-Ator, em abertura ou inexistente: o mesmo 404 sem dado alheio', async () => {
    const t = await montarComContas()
    await t.abrirConta(CNPJ_B, MASTER_B, true)
    const emAbertura = await t.abrirConta('44555666000130', 'vinculo:saldo-master-abertura', false)
    await t.ajustar(t.contaA, 'credito', 5_000)
    const id = (await t.paginas(t.contaA, MASTER_A, '', 5)).itens[0].id

    const quem: Record<string, { conta: string; ator: string | null; parceiro?: string }> = {
      outroMaster: { conta: t.contaA, ator: MASTER_B },
      semVinculo: { conta: t.contaA, ator: 'vinculo:saldo-ninguem' },
      semAtor: { conta: t.contaA, ator: null },
      outroParceiro: { conta: t.contaA, ator: MASTER_A, parceiro: PARCEIRO_COMETA },
      emAberturaDaSemente: { conta: CONTA_EM_ABERTURA_DA_SEMENTE, ator: MASTER_A },
      emAbertura: { conta: emAbertura, ator: 'vinculo:saldo-master-abertura' },
    }
    for (const rotaDe of [(c: string) => c + '/extrato', (c: string) => c + '/lancamentos/' + id]) {
      const referencia = semRequisicao(
        await t.chamar({ rota: '/contas/' + rotaDe('qa-nao-existe'), ator: MASTER_A }),
      )
      expect(referencia).toMatchObject({ status: 404, corpo: { erro: 'conta_inexistente' } })
      for (const [nome, { conta, ...resto }] of Object.entries(quem)) {
        const r = await t.chamar({ rota: '/contas/' + rotaDe(conta), ...resto })
        expect(semRequisicao(r), nome).toEqual(referencia)
        const texto = JSON.stringify(r.corpo)
        expect(texto, nome).not.toContain(t.contaA)
        expect(texto, nome).not.toContain('5000')
      }
    }
    // Período grande demais numa conta que o leitor não vê continua 404: a existência não vaza.
    const longo = await t.extrato(t.contaA, MASTER_B, '?de=2000-01-01')
    expect(longo).toMatchObject({ status: 404, corpo: { erro: 'conta_inexistente' } })

    // Controle positivo: a retaguarda lê, e precisa do motivo.
    const retaguarda = await t.chamar({
      rota: '/contas/' + t.contaA + '/extrato',
      papel: 'retaguarda',
    })
    expect(retaguarda.status).toBe(200)
    expect(paginaExtratoCoreSchema.parse(retaguarda.corpo).total).toBe(1)
    const unico = await t.chamar({
      rota: '/contas/' + t.contaA + '/lancamentos/' + id,
      papel: 'retaguarda',
    })
    expect(unico.status).toBe(200)
    for (const rota of ['/extrato', '/lancamentos/' + id]) {
      const semMotivo = await t.chamar({
        rota: '/contas/' + t.contaA + rota,
        papel: 'retaguarda',
        motivo: false,
      })
      expect(semMotivo).toMatchObject({ status: 400, corpo: { erro: 'entrada_invalida' } })
    }
  })
}
