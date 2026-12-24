import { once } from 'node:events'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import pg from 'pg'
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest'
import {
  boletoCoreV1Schema,
  paginaBoletosCoreSchema,
  resumoCarteiraCoreSchema,
  rotasCoreV1,
  type RotaCore,
} from '@ib/contratos/core-fundacao'
import { estadoCobrancaSchema, type EstadoCobranca } from '../src/cobranca/estado.ts'
import { criarRotas, rotas } from '../src/cobranca/carteira/rotas.ts'
import {
  dividirArredondando,
  proximoDiaUtil,
  valorAPagar,
  type EncargosDoBoleto,
} from '../src/cobranca/carteira/valor.ts'
import { gravarCobranca } from '../src/cobranca/postgres-semente.ts'
import {
  rotearCobranca,
  type ApoioDoRoteador,
  type PedidoCobranca,
} from '../src/cobranca/roteador.ts'
import type { Contexto } from '../src/repositorio.ts'
import { repositorioLocal } from '../src/repositorio-arquivo.ts'
import { repositorioPostgres } from '../src/repositorio-postgres.ts'
import { estadoDaSemente } from '../src/semente.ts'
import { criarServidor } from '../src/servidor.ts'

// COB-E1 e COB-E2: valor a pagar e carteira de boletos. Só dados fictícios. Os testes [PG] usam o
// banco descartável de `CORE_TESTE_DATABASE_URL` (nunca o Supabase).

const HOJE = new Date('2026-12-23T12:00:00Z')
const PARCEIRO = 'aurora-teste'
const CONTA = 'aurora-leitura-1-conta'
const OUTRA_CONTA = 'aurora-leitura-2-conta'
const MASTER = 'vinculo:massa-master-aurora-1'
const em = (dia: string) => new Date(dia + 'T12:00:00Z')

// ---------------------------------------------------------------------------------------------
describe('COB-E1 · valor a pagar (função pura)', () => {
  const exemplo: EncargosDoBoleto = {
    valorCentavos: 100_000,
    vencimento: '2027-01-15',
    jurosPbMes: 100,
    multaPb: 200,
    descontoPb: 500,
    descontoAte: '2027-01-08',
  }
  const semFeriado = new Set<string>()

  it('TC-28: o exemplo do PO em 08/01, 09/01, 15/01 e 25/01/2027', () => {
    const valor = (dia: string) => valorAPagar(exemplo, dia, semFeriado)
    expect([
      valor('2027-01-08'),
      valor('2027-01-09'),
      valor('2027-01-15'),
      valor('2027-01-25'),
    ]).toEqual([95_000, 100_000, 100_000, 102_333])
  })

  it('TC-29: cada encargo é arredondado sozinho (multa 247 e juros 4 sobre 12345)', () => {
    const boleto: EncargosDoBoleto = {
      valorCentavos: 12_345,
      vencimento: '2027-01-15',
      jurosPbMes: 100,
      multaPb: 200,
      descontoPb: 0,
      descontoAte: null,
    }
    expect(valorAPagar(boleto, '2027-01-16', semFeriado)).toBe(12_345 + 247 + 4)
  })

  it('TC-30: fração exatamente de meio centavo vai para o par', () => {
    expect(dividirArredondando(5n, 10n)).toBe(0n) // 0,5 -> 0
    expect(dividirArredondando(15n, 10n)).toBe(2n) // 1,5 -> 2
    expect(dividirArredondando(25n, 10n)).toBe(2n) // 2,5 -> 2
    expect(dividirArredondando(35n, 10n)).toBe(4n) // 3,5 -> 4
    expect(dividirArredondando(26n, 10n)).toBe(3n)
    expect(dividirArredondando(24n, 10n)).toBe(2n)
    // 10001 x 5% = 500,05 e 10010 x 5% = 500,5: só o segundo é meio centavo exato.
    const desconto = (valorCentavos: number): EncargosDoBoleto => ({
      valorCentavos,
      vencimento: '2027-01-15',
      jurosPbMes: 0,
      multaPb: 0,
      descontoPb: 500,
      descontoAte: '2027-01-15',
    })
    expect(valorAPagar(desconto(10_010), '2027-01-10', semFeriado)).toBe(10_010 - 500)
    expect(valorAPagar(desconto(10_030), '2027-01-10', semFeriado)).toBe(10_030 - 502) // 501,5 -> 502
  })

  it('TC-31: vencimento em sexta que virou feriado vale até a segunda, sem multa nem juros', () => {
    const sexta = '2027-01-15'
    const comFeriado = new Set([sexta])
    const boleto = { ...exemplo, descontoPb: 0, descontoAte: null }
    expect(proximoDiaUtil(sexta, comFeriado)).toBe('2027-01-18')
    expect(valorAPagar(boleto, '2027-01-18', comFeriado)).toBe(100_000)
    expect(valorAPagar(boleto, '2027-01-19', comFeriado)).toBeGreaterThan(100_000)
    // Sem a linha do feriado, a segunda já pagaria encargos.
    expect(valorAPagar(boleto, '2027-01-18', semFeriado)).toBeGreaterThan(100_000)
  })

  it('juros contam do vencimento gravado, em dias corridos, e só inteiros saem', () => {
    // Vencimento num sábado (2027-01-16): efetivo segunda 18; em 19/01 são 3 dias corridos.
    const boleto: EncargosDoBoleto = {
      valorCentavos: 100_000,
      vencimento: '2027-01-16',
      jurosPbMes: 100,
      multaPb: 200,
      descontoPb: 0,
      descontoAte: null,
    }
    expect(valorAPagar(boleto, '2027-01-18', semFeriado)).toBe(100_000)
    const pago = valorAPagar(boleto, '2027-01-19', semFeriado)
    expect(pago).toBe(100_000 + 2_000 + 100) // juros 100000*100*3/300000 = 100
    expect(Number.isInteger(pago)).toBe(true)
  })
})

// ---------------------------------------------------------------------------------------------
/** Massa fictícia da carteira, com `hoje` em 23/12/2026. */
function massa(parceiro: string, conta: string, outraConta: string): EstadoCobranca {
  const t = '2026-12-20T10:00:00.000Z'
  const foto = (nome: string, grupo = 'Clientes') => ({
    nome,
    documento: '11222333000181',
    email: 'contato@exemplo.test',
    cep: '01001000',
    endereco: 'Rua Fictícia, 10',
    grupo,
  })
  const boleto = (
    id: string,
    situacao: string,
    extra: Record<string, unknown> = {},
    contaDoBoleto = conta,
  ) => ({
    id,
    parceiro,
    conta: contaDoBoleto,
    cedente: 'ced-1',
    tipo: 'simples',
    pagador: 'pag-1',
    pagadorFoto: foto('Padaria Nova Ltda'),
    descricao: 'Mensalidade ' + id,
    valorOriginalCentavos: 15_000,
    jurosPbMes: 100,
    multaPb: 200,
    descontoPb: 0,
    situacao,
    versaoRegistro: 1,
    emitidoPor: 'vinculo:teste',
    solicitacao: 'sol-' + id,
    dataEmissao: '2026-12-01',
    emitidoEm: t,
    atualizadoEm: t,
    ...extra,
  })
  const registro = (id: string, numero: number, vencimento: string, valor = 15_000) => ({
    boleto: id,
    versao: 1,
    parceiro,
    cedente: 'ced-1',
    nossoNumero: String(numero).padStart(10, '0'),
    valorCentavos: valor,
    vencimento,
    linhaDigitavel: '1'.repeat(47),
    codigoBarras: '2'.repeat(34) + String(numero).padStart(10, '0'),
    motivo: 'emissao',
    criadoEm: t,
  })
  const lista: [string, string, string, Record<string, unknown>?][] = [
    ['b-avencer', 'aberto', '2027-01-20'],
    ['b-vencido', 'aberto', '2026-12-10'], // 13 dias: multa 300, juros 65
    ['b-protestado', 'aberto', '2026-12-01', { protesto: 'protestado' }],
    [
      'b-recorrente',
      'aberto',
      '2027-02-01',
      { tipo: 'recorrente', serie: 'ser-1', parcelaNumero: 1 },
    ],
    [
      'b-pago',
      'pago',
      '2026-12-15',
      { pagoEm: '2026-12-22T15:00:00.000Z', valorPagoCentavos: 15_100 },
    ],
    ['b-cancelado', 'cancelado', '2027-01-05'],
    ['b-recusado', 'recusado', '2027-01-05', { motivoRecusa: 'Pagador irregular.' }],
    ['b-registrando', 'em_registro', '2027-01-05'],
  ]
  const registros = [
    ...lista.map(([id, , vencimento], indice) => registro(id, indice + 1, vencimento)),
    registro('b-outra-conta', 20, '2027-01-20'),
    { ...registro('b-oficina', 21, '2027-01-25'), cedente: 'ced-2' },
  ]
  return estadoCobrancaSchema.parse({
    cedentes: [
      {
        id: 'ced-1',
        parceiro,
        conta,
        nome: 'Padaria Fictícia',
        documento: '11222333000181',
        codigoCedente: '1234',
        situacao: 'ativo',
        criadoPor: 'operador:ana',
        criadoEm: t,
      },
      {
        id: 'ced-2',
        parceiro,
        conta,
        nome: 'Oficina Fictícia',
        documento: '22333444000155',
        codigoCedente: '5678',
        situacao: 'ativo',
        criadoPor: 'operador:ana',
        criadoEm: t,
      },
    ],
    grupos: [{ conta, nome: 'Clientes', parceiro, criadoPor: 'vinculo:teste', criadoEm: t }],
    series: [
      {
        id: 'ser-1',
        parceiro,
        conta,
        tipo: 'recorrente',
        total: 2,
        solicitacao: 'sol-ser-1',
        criadoEm: t,
      },
    ],
    pagadores: [{ id: 'pag-1', parceiro, conta, criadoEm: t }],
    pagadorVersoes: [
      {
        pagador: 'pag-1',
        versao: 1,
        parceiro,
        conta,
        nome: 'Padaria Nova Ltda',
        documento: '11222333000181',
        email: 'contato@exemplo.test',
        cep: '01001000',
        endereco: 'Rua Fictícia, 10',
        grupo: 'Clientes',
        ator: 'vinculo:teste',
        criadoEm: t,
      },
    ],
    boletos: [
      ...lista.map(([id, situacao, , extra]) => boleto(id, situacao, extra)),
      // Do mesmo parceiro, mas de outra conta: nunca aparece na conta lida.
      boleto('b-outra-conta', 'aberto', {}, outraConta),
      // Do cedente 2, para o filtro por cedente.
      boleto('b-oficina', 'aberto', { cedente: 'ced-2' }),
    ],
    registros: registros,
    // O banco exige a reserva do nosso número de cada versão registrada.
    nossosNumeros: registros.map((r) => ({
      cedente: r.cedente,
      numero: r.nossoNumero,
      parceiro,
      boleto: r.boleto,
      criadoEm: t,
    })),
    eventos: [
      {
        seq: 2,
        boleto: 'b-pago',
        parceiro,
        tipo: 'pago',
        descricao: 'Boleto pago',
        atorTipo: 'sistema',
        atorId: 'registradora',
        quando: '2026-12-22T15:00:00.000Z',
      },
      {
        seq: 1,
        boleto: 'b-pago',
        parceiro,
        tipo: 'emitido',
        descricao: 'Boleto emitido',
        atorTipo: 'vinculo',
        atorId: 'teste',
        quando: t,
      },
    ],
  })
}

const pastas: string[] = []
afterEach(async () => {
  for (const pasta of pastas.splice(0)) await rm(pasta, { recursive: true, force: true })
})

async function repositorioComMassa(relogio = HOJE) {
  const pasta = await mkdtemp(join(tmpdir(), 'core-carteira-'))
  pastas.push(pasta)
  const estado = estadoDaSemente(HOJE, { massaLeitura: true, massaTef: true })
  estado.cobranca = massa(PARCEIRO, CONTA, OUTRA_CONTA)
  await writeFile(join(pasta, 'core.json'), JSON.stringify(estado))
  return repositorioLocal(pasta, { agora: () => relogio })
}

const rota = (id: string): RotaCore => rotasCoreV1.find((item) => item.id === id)!

async function pedidoDe(id: string, extra: Partial<PedidoCobranca> = {}, relogio = HOJE) {
  const repo = await repositorioComMassa(relogio)
  const dono = repo.doParceiro(PARCEIRO)
  const apoio: ApoioDoRoteador = {
    configuracao: () => dono.configuracao(),
    registrarTrilha: (entrada) => repo.registrarTrilha(entrada),
  }
  const pedido: PedidoCobranca = {
    rota: rota(id),
    parceiro: PARCEIRO,
    parametros: { conta: CONTA },
    filtros: undefined,
    entrada: undefined,
    contexto: { ator: MASTER, requisicao: 'req-1', rota: id } satisfies Contexto,
    papel: 'bff',
    ator: MASTER,
    cobranca: dono.cobranca(),
    ...extra,
  }
  return { repo, apoio, pedido }
}

async function chamar(
  id: string,
  extra: Partial<PedidoCobranca> = {},
  relogio = HOJE,
  tabela = criarRotas(() => relogio),
) {
  const { pedido, apoio } = await pedidoDe(id, extra, relogio)
  const { cobranca, ...resto } = pedido
  return rotearCobranca({ ...resto, cobranca: () => cobranca }, apoio, tabela)
}

const lista = async (filtros: Record<string, unknown> = {}, relogio = HOJE) => {
  const resposta = await chamar('cobranca.boletos.listar', { filtros }, relogio)
  expect(resposta.status).toBe(200)
  return paginaBoletosCoreSchema.parse(resposta.corpo)
}

// ---------------------------------------------------------------------------------------------
describe('COB-E2 · carteira de boletos', () => {
  it('a) boleto vencido lido na rota traz os encargos da regra, em centavos inteiros', async () => {
    const resposta = await chamar('cobranca.boletos.obter', {
      parametros: { conta: CONTA, id: 'b-vencido' },
    })
    const boleto = boletoCoreV1Schema.parse(resposta.corpo)
    expect(boleto).toMatchObject({
      status: 'vencido',
      situacao: 'aberto',
      valorCentavos: 15_000,
      valorAtualCentavos: 15_000 + 300 + 65,
      nossoNumero: '0000000002',
      cedente: { id: 'ced-1', nome: 'Padaria Fictícia' },
      pagador: { id: 'pag-1', nome: 'Padaria Nova Ltda', grupo: 'Clientes' },
    })
    expect(Number.isInteger(boleto.valorAtualCentavos)).toBe(true)
  })

  it('QA-CC06-1 a 3 e QA-CC07-1: o valor e o status acompanham o relógio do repositório', async () => {
    const ler = async (dia: string) => {
      const resposta = await chamar(
        'cobranca.boletos.obter',
        { parametros: { conta: CONTA, id: 'b-avencer' } },
        em(dia),
      )
      return boletoCoreV1Schema.parse(resposta.corpo)
    }
    expect(await ler('2027-01-10')).toMatchObject({
      status: 'a-vencer',
      valorAtualCentavos: 15_000,
    })
    expect(await ler('2027-01-20')).toMatchObject({
      status: 'a-vencer',
      valorAtualCentavos: 15_000,
    })
    // 25/01: 5 dias de atraso, multa 300, juros 15000*100*5/300000 = 25.
    expect(await ler('2027-01-25')).toMatchObject({
      status: 'vencido',
      valorAtualCentavos: 15_000 + 300 + 25,
    })
  })

  it('o dia contábil é o de São Paulo: 02:00 UTC ainda é o dia anterior', async () => {
    const resposta = await chamar(
      'cobranca.boletos.obter',
      { parametros: { conta: CONTA, id: 'b-avencer' } },
      new Date('2027-01-21T02:00:00Z'), // 20/01 23:00 em São Paulo
    )
    expect(boletoCoreV1Schema.parse(resposta.corpo).status).toBe('a-vencer')
  })

  it('CB-24: protestado vence sobre vencido, e os indicadores vão separados', async () => {
    const resposta = await chamar('cobranca.boletos.obter', {
      parametros: { conta: CONTA, id: 'b-protestado' },
    })
    expect(boletoCoreV1Schema.parse(resposta.corpo)).toMatchObject({
      status: 'protestado',
      protestado: true,
      negativado: false,
      negociado: false,
    })
  })

  it('detalhe traz o histórico em ordem; só o detalhe traz', async () => {
    const detalhe = await chamar('cobranca.boletos.obter', {
      parametros: { conta: CONTA, id: 'b-pago' },
    })
    const boleto = boletoCoreV1Schema.parse(detalhe.corpo)
    expect(boleto.historico?.map((item) => item.descricao)).toEqual([
      'Boleto emitido',
      'Boleto pago',
    ])
    expect(boleto).toMatchObject({
      status: 'pago',
      valorPagoCentavos: 15_100,
      valorAtualCentavos: 15_100,
    })
    const pagina = await lista()
    expect(pagina.itens.every((item) => item.historico === undefined)).toBe(true)
  })

  it('b) lista e resumo no mesmo instante: as contagens batem', async () => {
    const pagina = await lista()
    // 8 da conta e do cedente 1 e 2; "b-outra-conta" é de outra conta. 2 fora da lista.
    expect(pagina.contagens).toEqual({
      todos: 7,
      recorrencias: 1,
      'a-vencer': 3, // b-avencer, b-recorrente, b-oficina
      vencido: 1,
      protestado: 1,
      pago: 1,
      cancelado: 1,
      negativado: 0,
      negociado: 0,
      'em-registro': 1,
      recusado: 1,
    })
    expect(pagina.total).toBe(7)
    expect(pagina.itens).toHaveLength(7)
    for (const status of ['a-vencer', 'vencido', 'pago', 'protestado'] as const) {
      const filtrada = await lista({ status })
      expect(filtrada.total, status).toBe(pagina.contagens[status])
      expect(filtrada.itens.every((item) => item.status === status)).toBe(true)
      // As contagens não dependem do filtro de status.
      expect(filtrada.contagens).toEqual(pagina.contagens)
    }
    const resumo = resumoCarteiraCoreSchema.parse(
      (await chamar('cobranca.resumo', { filtros: { periodo: 'total' } })).corpo,
    )
    expect(resumo.aVencer.quantidade).toBe(pagina.contagens['a-vencer'])
    expect(resumo.vencidos.quantidade).toBe(
      (pagina.contagens.vencido ?? 0) + (pagina.contagens.protestado ?? 0),
    )
    expect(resumo.pagos.quantidade).toBe(pagina.contagens.pago)
    const somaLista = (status: string) =>
      pagina.itens
        .filter((item) => item.status === status)
        .reduce((total, item) => total + item.valorAtualCentavos, 0)
    expect(resumo.aVencer.valorCentavos).toBe(somaLista('a-vencer'))
    expect(resumo.vencidos.valorCentavos).toBe(somaLista('vencido') + somaLista('protestado'))
  })

  it('QA-CC07-3 (dúvida P156 q.7): recusado e em-registro contam, não filtram e não entram na lista', async () => {
    const pagina = await lista()
    expect(pagina.contagens).toMatchObject({ recusado: 1, 'em-registro': 1 })
    expect(pagina.itens.map((item) => item.id)).not.toContain('b-recusado')
    expect(pagina.itens.map((item) => item.id)).not.toContain('b-registrando')
    expect(
      rota('cobranca.boletos.listar').consulta!.safeParse({ status: 'recusado' }).success,
    ).toBe(false)
  })

  it('paginação, filtro por cedente, período, busca e recorrências', async () => {
    const primeira = await lista({ tamanho: 3, pagina: 1 })
    const segunda = await lista({ tamanho: 3, pagina: 2 })
    expect(primeira).toMatchObject({ total: 7, pagina: 1, tamanho: 3 })
    expect(primeira.itens).toHaveLength(3)
    expect(segunda.itens).toHaveLength(3)
    expect(new Set([...primeira.itens, ...segunda.itens].map((item) => item.id)).size).toBe(6)
    expect((await lista({ cedenteId: 'ced-2' })).itens.map((item) => item.id)).toEqual([
      'b-oficina',
    ])
    expect((await lista({ cedenteId: 'ced-2' })).contagens.todos).toBe(1)
    const noMes = await lista({ de: '2027-01-01', ate: '2027-01-31' })
    expect(noMes.itens.map((item) => item.vencimento).every((v) => v.startsWith('2027-01'))).toBe(
      true,
    )
    expect((await lista({ busca: 'B-PAGO' })).itens.map((i) => i.id)).toEqual(['b-pago'])
    expect((await lista({ busca: '11.222.333' })).total).toBe(7)
    expect((await lista({ status: 'recorrencias' })).itens.map((i) => i.id)).toEqual([
      'b-recorrente',
    ])
  })

  it('QA-CC07-7: nada na carteira devolve lista vazia, contagens zeradas e resumo zerado', async () => {
    const pagina = await lista({ cedenteId: 'sem-boletos' })
    expect(pagina).toMatchObject({ itens: [], total: 0 })
    expect(Object.values(pagina.contagens)).toEqual(Array(11).fill(0))
    const resumo = resumoCarteiraCoreSchema.parse(
      (await chamar('cobranca.resumo', { filtros: { periodo: '30', cedenteId: 'sem-boletos' } }))
        .corpo,
    )
    expect(resumo).toMatchObject({
      aVencer: { quantidade: 0, valorCentavos: 0 },
      vencidos: { quantidade: 0, valorCentavos: 0 },
      pagos: { quantidade: 0, valorCentavos: 0 },
      recebidosPorDia: [],
      proximosVencimentos: [],
    })
  })

  it('c) boleto de outra conta, de outro parceiro ou inventado: 404 boleto_inexistente igual', async () => {
    const corpos: string[] = []
    for (const id of ['b-outra-conta', 'nao-existe']) {
      const erro = await chamar('cobranca.boletos.obter', {
        parametros: { conta: CONTA, id },
      }).catch((e: unknown) => e)
      expect(erro, id).toMatchObject({ erro: 'boleto_inexistente', status: 404 })
      corpos.push((erro as Error).message)
    }
    // Outro parceiro: o repositório do Cometa não enxerga a cobrança do Aurora (R-17).
    const { repo } = await pedidoDe('cobranca.boletos.obter')
    const cometa = repo.doParceiro('cometa-teste').cobranca()
    expect(await cometa.boleto(CONTA, 'b-avencer')).toBeNull()
    expect(new Set(corpos).size).toBe(1)
  })

  it('D1: conta de outro Master, sem ator ou inexistente dá 404 conta_inexistente nas três rotas', async () => {
    for (const id of ['cobranca.boletos.listar', 'cobranca.boletos.obter', 'cobranca.resumo']) {
      for (const extra of [
        { parametros: { conta: OUTRA_CONTA, id: 'b-avencer' } },
        { ator: undefined },
        { parametros: { conta: 'nao-existe', id: 'b-avencer' } },
      ] as Partial<PedidoCobranca>[]) {
        const erro = await chamar(id, {
          filtros: id === 'cobranca.resumo' ? { periodo: '30' } : {},
          parametros: { conta: CONTA, id: 'b-avencer' },
          ...extra,
        }).catch((e: unknown) => e)
        expect(erro, id + JSON.stringify(extra)).toMatchObject({
          erro: 'conta_inexistente',
          status: 404,
        })
      }
    }
  })

  it('resumo: janela de 7 dias, recebidos por dia e atrasos por pagador e grupo', async () => {
    const resposta = await chamar('cobranca.resumo', { filtros: { periodo: '7' } })
    const resumo = resumoCarteiraCoreSchema.parse(resposta.corpo)
    expect(resumo.pagos).toEqual({ quantidade: 1, valorCentavos: 15_100 })
    expect(resumo.recebidosPorDia).toEqual([{ dia: '2026-12-22', valorCentavos: 15_100 }])
    // Janela de 7 dias: vencimentos de 17/12 a 23/12 em atraso: nenhum. Os de 10/12 e 01/12 ficam fora.
    expect(resumo.vencidos).toEqual({ quantidade: 0, valorCentavos: 0 })
    // A vencer até 29/12: nenhum (o mais próximo é 05/01... e 20/01).
    expect(resumo.aVencer.quantidade).toBe(0)
    const total = resumoCarteiraCoreSchema.parse(
      (await chamar('cobranca.resumo', { filtros: { periodo: 'total' } })).corpo,
    )
    expect(total.proximosVencimentos.map((item) => item.id)).toEqual([
      'b-avencer',
      'b-oficina',
      'b-recorrente',
    ])
    expect(total.pagadoresEmAtraso).toEqual([
      {
        id: 'pag-1',
        nome: 'Padaria Nova Ltda',
        grupo: 'Clientes',
        valorCentavos: total.vencidos.valorCentavos,
        boletoId: expect.any(String),
      },
    ])
    expect(total.gruposEmAtraso).toEqual([
      { grupo: 'Clientes', valorCentavos: total.vencidos.valorCentavos },
    ])
    const doCedente2 = resumoCarteiraCoreSchema.parse(
      (await chamar('cobranca.resumo', { filtros: { periodo: 'total', cedenteId: 'ced-2' } }))
        .corpo,
    )
    expect(doCedente2.aVencer.quantidade).toBe(1)
    expect(doCedente2.vencidos.quantidade).toBe(0)
  })

  it('as rotas só leem: o arquivo e a trilha não mudam', async () => {
    const { repo, pedido, apoio } = await pedidoDe('cobranca.boletos.listar', { filtros: {} })
    const antes = (await repo.trilha()).length
    const { cobranca, ...resto } = pedido
    await rotearCobranca({ ...resto, cobranca: () => cobranca }, apoio, rotas)
    expect((await repo.trilha()).length).toBe(antes)
  })
})

// ---------------------------------------------------------------------------------------------
describe('COB-E2 · pelo servidor', () => {
  async function abrir() {
    const repo = await repositorioComMassa()
    const servidor = criarServidor(repo, { autenticacao: 'aviso', log: () => undefined })
    servidor.listen(0, '127.0.0.1')
    await once(servidor, 'listening')
    const endereco = servidor.address()
    if (!endereco || typeof endereco === 'string') throw new Error('Porta indisponível.')
    const base = 'http://127.0.0.1:' + endereco.port + '/core/v1'
    const ler = async (caminho: string, ator = MASTER) => {
      const resposta = await fetch(base + caminho, {
        headers: { 'X-Parceiro': PARCEIRO, 'X-Ator': ator },
      })
      return { status: resposta.status, corpo: (await resposta.json()) as Record<string, unknown> }
    }
    const fechar = async () => {
      servidor.close()
      await once(servidor, 'close')
    }
    return { ler, fechar }
  }

  it('lista, detalhe e resumo respondem no formato do contrato; 404 e 400 sem vazar', async () => {
    const { ler, fechar } = await abrir()
    try {
      const base = '/contas/' + CONTA + '/cobranca'
      const pagina = await ler(base + '/boletos?pagina=1&tamanho=2')
      expect(pagina.status).toBe(200)
      expect(paginaBoletosCoreSchema.parse(pagina.corpo).itens).toHaveLength(2)
      const detalhe = await ler(base + '/boletos/b-avencer')
      expect(detalhe.status).toBe(200)
      boletoCoreV1Schema.parse(detalhe.corpo)
      const resumo = await ler(base + '/resumo?periodo=30')
      expect(resumo.status).toBe(200)
      resumoCarteiraCoreSchema.parse(resumo.corpo)
      expect(await ler(base + '/boletos/b-outra-conta')).toMatchObject({
        status: 404,
        corpo: { erro: 'boleto_inexistente' },
      })
      expect(await ler(base + '/boletos?tamanho=101')).toMatchObject({
        status: 400,
        corpo: { erro: 'entrada_invalida' },
      })
      expect(await ler(base + '/boletos?status=recusado')).toMatchObject({ status: 400 })
      expect(await ler(base + '/resumo')).toMatchObject({ status: 400 })
      const alheia = await ler('/contas/' + OUTRA_CONTA + '/cobranca/boletos')
      expect(alheia).toMatchObject({ status: 404, corpo: { erro: 'conta_inexistente' } })
      expect(JSON.stringify(alheia.corpo)).not.toContain('b-outra-conta')
    } finally {
      await fechar()
    }
  })
})

// ---------------------------------------------------------------------------------------------
const url = process.env.CORE_TESTE_DATABASE_URL

describe.skipIf(!url)('[PG] carteira de boletos no Postgres', () => {
  let dono: pg.Pool
  let app: pg.Pool
  beforeAll(() => {
    dono = new pg.Pool({ connectionString: url, max: 4 })
    app = new pg.Pool({ connectionString: url, max: 10, options: '-c role=core_app' })
  })
  afterAll(async () => {
    await app.end()
    await dono.end()
  })

  async function abrir() {
    const repo = repositorioPostgres(app, { agora: () => HOJE, administracao: dono })
    await repo.restaurar({
      ator: 'sistema:teste',
      requisicao: 'preparo-carteira',
      rota: 'admin.semente.restaurar',
    })
    const c = await dono.connect()
    try {
      await c.query('BEGIN')
      await gravarCobranca(c, massa('demo', 'atlas', 'nova-rota'))
      await c.query(
        `INSERT INTO core.vinculo_master (id, parceiro_id, conta_id, pessoa, nome, perfil, poderes,
           vinculado_por, vinculado_em)
         VALUES ('pg-master-carteira', 'demo', 'atlas', 'vinculo:pg-master-carteira', 'Master Fictício',
           'master', ARRAY['cobranca'], 'operador:ana', now())`,
      )
      await c.query('COMMIT')
    } catch (erro) {
      await c.query('ROLLBACK')
      throw erro
    } finally {
      c.release()
    }
    return repo.doParceiro('demo').cobranca()
  }

  it('lista, detalhe com histórico e resumo vêm do banco, com as mesmas contas do arquivo', async () => {
    const cobranca = await abrir()
    const ator = 'vinculo:pg-master-carteira'
    const chamarPg = async (id: string, extra: Partial<PedidoCobranca>) => {
      const tabela = criarRotas(() => HOJE)
      const resposta = await tabela[id]!({
        rota: rota(id),
        parceiro: 'demo',
        parametros: { conta: 'atlas' },
        filtros: undefined,
        entrada: undefined,
        contexto: { ator, requisicao: 'req-pg', rota: id },
        papel: 'bff',
        ator,
        cobranca,
        ...extra,
      })
      return resposta.corpo
    }
    const pagina = paginaBoletosCoreSchema.parse(
      await chamarPg('cobranca.boletos.listar', { filtros: {} }),
    )
    expect(pagina.contagens).toMatchObject({ todos: 7, vencido: 1, protestado: 1, recusado: 1 })
    const vencido = boletoCoreV1Schema.parse(
      await chamarPg('cobranca.boletos.obter', { parametros: { conta: 'atlas', id: 'b-vencido' } }),
    )
    expect(vencido.valorAtualCentavos).toBe(15_365)
    const pago = boletoCoreV1Schema.parse(
      await chamarPg('cobranca.boletos.obter', { parametros: { conta: 'atlas', id: 'b-pago' } }),
    )
    expect(pago.historico?.map((item) => item.descricao)).toEqual(['Boleto emitido', 'Boleto pago'])
    await expect(
      chamarPg('cobranca.boletos.obter', { parametros: { conta: 'atlas', id: 'b-outra-conta' } }),
    ).rejects.toMatchObject({ erro: 'boleto_inexistente' })
    resumoCarteiraCoreSchema.parse(
      await chamarPg('cobranca.resumo', { filtros: { periodo: '30' } }),
    )
  })
})
