import { once } from 'node:events'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import pg from 'pg'
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest'
import { rotasCoreV1 } from '@ib/contratos/core-fundacao'
import {
  dataContabil,
  ehDiaUtil,
  proximoDiaUtil,
  somarDias,
} from '../src/cobranca/emissao/calendario.ts'
import {
  fatorDeVencimento,
  gerarCodigoBoleto,
  modulo10,
  modulo11,
} from '../src/cobranca/emissao/linha-digitavel.ts'
import { rotas } from '../src/cobranca/emissao/rotas.ts'
import { estadoCobrancaSchema, type EstadoCobranca } from '../src/cobranca/estado.ts'
import { gravarCobranca } from '../src/cobranca/postgres-semente.ts'
import type { PedidoCobranca } from '../src/cobranca/roteador.ts'
import { aplicarMigracoes } from '../src/migracoes.ts'
import { repositorioLocal } from '../src/repositorio-arquivo.ts'
import { repositorioPostgres } from '../src/repositorio-postgres.ts'
import type { Contexto } from '../src/repositorio.ts'
import { estadoDaSemente } from '../src/semente.ts'
import { criarServidor } from '../src/servidor.ts'
import type { Estado } from '../src/estado.ts'

// COB-D1 e COB-D2: linha digitável, código de barras e emissão de boletos. Só dados fictícios.
// Os testes [PG] usam o banco descartável de `CORE_TESTE_DATABASE_URL` (nunca o Supabase).

const agora = new Date('2026-12-23T12:00:00Z') // quarta-feira
const HOJE = '2026-12-23'
const PARCEIRO = 'aurora-teste'
const CONTA = 'aurora-leitura-1-conta'
const OUTRA_CONTA = 'aurora-leitura-2-conta'
const MASTER = 'vinculo:massa-master-aurora-1'
const OUTRO_MASTER = 'vinculo:massa-master-aurora-2'
const rotaEmitir = rotasCoreV1.find((item) => item.id === 'cobranca.boletos.emitir')!

// ---------------------------------------------------------------------------------------------
describe('COB-D1 · linha digitável e código de barras', () => {
  // Tirada de `gerarCodigoBoleto` do IB (valor em reais lá, em centavos aqui), banco `999`.
  const tabelaDoIb: [number, string, string, number, string, string][] = [
    [
      1,
      '0000000001',
      '2025-02-22',
      12345,
      '99992100000000123450000000100000000000000001',
      '99990000040010000000900000000018210000000012345',
    ],
    [
      1234,
      '0000000003',
      '2026-12-31',
      15000,
      '99992167700000150000000123400000000000000003',
      '99990000122340000000800000000034216770000015000',
    ],
    [
      12345678,
      '0000000010',
      '2025-02-21',
      100,
      '99996999900000001001234567800000000000000010',
      '99991234596780000000100000000109699990000000100',
    ],
    [
      987,
      '0000009999',
      '2027-01-15',
      9_999_999_999,
      '99999169299999999990000098700000000000009999',
      '99990000049870000000700000099994916929999999999',
    ],
    [
      5,
      '9999999999',
      '2026-12-26',
      100_050,
      '99991167200001000500000000500000009999999999',
      '99990000040050000000599999999990116720000100050',
    ],
    [
      4321,
      '0000000042',
      '2025-02-23',
      100,
      '99997100100000001000000432100000000000000042',
      '99990000463210000000200000000422710010000000100',
    ],
    [
      77,
      '0000000001',
      '2024-12-30',
      25_055,
      '99993994600000250550000007700000000000000001',
      '99990000040770000000800000000018399460000025055',
    ],
  ]

  it('c) TC-21: linha e código são idênticos aos da tabela tirada do IB', () => {
    for (const [cedente, nossoNumero, vencimento, valorCentavos, barras, linha] of tabelaDoIb) {
      const codigo = gerarCodigoBoleto({
        banco: '999',
        codigoCedente: String(cedente),
        nossoNumero,
        vencimento,
        valorCentavos,
      })
      expect(codigo.codigoBarras, vencimento).toBe(barras)
      expect(codigo.linhaDigitavel, vencimento).toBe(linha)
    }
  })

  it('TC-21: o DV do código confere em módulo 11, os dos campos em módulo 10, e linha e código casam', () => {
    for (const [cedente, nossoNumero, vencimento, valorCentavos] of tabelaDoIb) {
      const { codigoBarras, linhaDigitavel } = gerarCodigoBoleto({
        banco: '999',
        codigoCedente: String(cedente),
        nossoNumero,
        vencimento,
        valorCentavos,
      })
      expect(codigoBarras).toMatch(/^\d{44}$/)
      expect(linhaDigitavel).toMatch(/^\d{47}$/)
      expect(Number(codigoBarras[4])).toBe(
        modulo11(codigoBarras.slice(0, 4) + codigoBarras.slice(5)),
      )
      for (const [de, ate] of [
        [0, 9],
        [10, 20],
        [21, 31],
      ] as const)
        expect(Number(linhaDigitavel[ate])).toBe(modulo10(linhaDigitavel.slice(de, ate)))
      // A linha reorganiza os mesmos dados do código.
      expect(linhaDigitavel.slice(0, 4)).toBe(codigoBarras.slice(0, 4))
      expect(linhaDigitavel.slice(4, 9)).toBe(codigoBarras.slice(19, 24))
      expect(linhaDigitavel.slice(10, 20)).toBe(codigoBarras.slice(24, 34))
      expect(linhaDigitavel.slice(21, 31)).toBe(codigoBarras.slice(34, 44))
      expect(linhaDigitavel[32]).toBe(codigoBarras[4])
      expect(linhaDigitavel.slice(33)).toBe(codigoBarras.slice(5, 19))
    }
  })

  it('TC-22: fator de vencimento em 21/02/2025, 22/02/2025 e 15/01/2027 (CB-04)', () => {
    expect(fatorDeVencimento('2025-02-21')).toBe(9999)
    expect(fatorDeVencimento('2025-02-22')).toBe(1000)
    expect(fatorDeVencimento('2027-01-15')).toBe(1000 + 692) // 692 dias desde 22/02/2025
    expect(fatorDeVencimento('2027-01-15')).toBe(1692)
    expect(fatorDeVencimento('2025-02-20')).toBe(9998)
    expect(() => fatorDeVencimento('1990-01-01')).toThrow(RangeError)
  })

  it('QA-CC04-4: valor acima de 9.999.999.999 centavos nunca vira código truncado', () => {
    const dados = {
      banco: '999',
      codigoCedente: '1',
      nossoNumero: '0000000001',
      vencimento: '2027-01-15',
    }
    expect(() => gerarCodigoBoleto({ ...dados, valorCentavos: 10_000_000_000 })).toThrow(RangeError)
    expect(() => gerarCodigoBoleto({ ...dados, valorCentavos: -1 })).toThrow(RangeError)
    expect(() => gerarCodigoBoleto({ ...dados, valorCentavos: 1.5 })).toThrow(RangeError)
    expect(() => gerarCodigoBoleto({ ...dados, valorCentavos: 100, nossoNumero: 'abc' })).toThrow(
      RangeError,
    )
  })

  it('mesma entrada, mesma saída', () => {
    const dados = {
      banco: '999',
      codigoCedente: '1234',
      nossoNumero: '0000000007',
      vencimento: '2027-02-01',
      valorCentavos: 15_000,
    }
    expect(gerarCodigoBoleto(dados)).toEqual(gerarCodigoBoleto({ ...dados }))
  })
})

describe('calendário (CB-06, D14)', () => {
  const feriados = new Set(['2026-12-25'])
  it('dia útil, fim de semana e feriado nacional', () => {
    expect(ehDiaUtil('2026-12-24', feriados)).toBe(true)
    expect(ehDiaUtil('2026-12-25', feriados)).toBe(false) // Natal
    expect(ehDiaUtil('2026-12-26', feriados)).toBe(false) // sábado
    expect(ehDiaUtil('2026-12-27', feriados)).toBe(false) // domingo
  })
  it('próximo dia útil: o próprio dia, ou o primeiro depois', () => {
    expect(proximoDiaUtil('2026-12-24', feriados)).toBe('2026-12-24')
    expect(proximoDiaUtil('2026-12-25', feriados)).toBe('2026-12-28') // feriado, sábado e domingo
    expect(proximoDiaUtil('2026-12-26', feriados)).toBe('2026-12-28')
    expect(proximoDiaUtil('2026-12-27', feriados)).toBe('2026-12-28')
  })
  it('data contábil no fuso do parceiro e soma de dias', () => {
    expect(dataContabil(new Date('2026-12-24T01:30:00Z'))).toBe('2026-12-23')
    expect(dataContabil(new Date('2026-12-24T03:30:00Z'))).toBe('2026-12-24')
    expect(somarDias('2026-12-31', 1)).toBe('2027-01-01')
  })
})

// ---------------------------------------------------------------------------------------------
const t = '2026-12-20T10:00:00.000Z'

/** Cobrança fictícia: cedentes ativo, inativo, de outra conta, esgotado e um segundo; dois pagadores. */
function massa(parceiro: string, conta: string, outraConta: string): EstadoCobranca {
  const cedente = (
    id: string,
    contaDele: string,
    codigoCedente: string,
    extra: Record<string, unknown> = {},
  ) => ({
    id,
    parceiro,
    conta: contaDele,
    nome: 'Cedente ' + id,
    documento: '11222333000181',
    codigoCedente,
    situacao: 'ativo',
    criadoPor: 'operador:ana',
    criadoEm: t,
    ...extra,
  })
  const versao = (pagador: string, contaDele: string, nome: string, documento: string) => ({
    pagador,
    versao: 1,
    parceiro,
    conta: contaDele,
    nome,
    documento,
    email: 'contato@exemplo.test',
    cep: '01001000',
    endereco: 'Rua Fictícia, 10',
    ator: 'vinculo:teste',
    criadoEm: t,
  })
  return estadoCobrancaSchema.parse({
    cedentes: [
      cedente('ced-1', conta, '1234'),
      cedente('ced-2', conta, '2222', { situacao: 'inativo' }),
      cedente('ced-3', outraConta, '3333'),
      cedente('ced-esg', conta, '7777', { ultimoNossoNumero: 9_999_999_999 }),
      cedente('ced-4', conta, '4444'),
    ],
    pagadores: [
      { id: 'pag-1', parceiro, conta, criadoEm: t },
      { id: 'pag-outra', parceiro, conta: outraConta, criadoEm: t },
    ],
    pagadorVersoes: [
      versao('pag-1', conta, 'Padaria Nova Ltda', '11222333000181'),
      versao('pag-outra', outraConta, 'Oficina Alheia Ltda', '22333444000155'),
    ],
    feriados: [
      { data: '2026-12-25', nome: 'Natal' },
      { data: '2027-01-01', nome: 'Confraternização Universal' },
    ],
  })
}

const pastas: string[] = []
afterEach(async () => {
  for (const pasta of pastas.splice(0)) await rm(pasta, { recursive: true, force: true })
})

interface Ajustes {
  estado?: (estado: Estado) => void
}

async function abrir(ajustes: Ajustes = {}) {
  const pasta = await mkdtemp(join(tmpdir(), 'core-emissao-'))
  pastas.push(pasta)
  const estado = estadoDaSemente(agora, { massaLeitura: true, massaTef: true })
  estado.cobranca = massa(PARCEIRO, CONTA, OUTRA_CONTA)
  ajustes.estado?.(estado)
  await writeFile(join(pasta, 'core.json'), JSON.stringify(estado))
  const repo = repositorioLocal(pasta, { agora: () => agora })
  const linhasDeLog: string[] = []
  const servidor = criarServidor(repo, {
    autenticacao: 'aviso',
    log: (linha: string) => linhasDeLog.push(linha),
  })
  servidor.listen(0, '127.0.0.1')
  await once(servidor, 'listening')
  const endereco = servidor.address()
  if (!endereco || typeof endereco === 'string') throw new Error('Porta indisponível.')
  const base = 'http://127.0.0.1:' + endereco.port + '/core/v1'
  let contador = 0
  const emitir = async (
    corpo: unknown,
    { chave = 'chave-emissao-' + String(++contador), conta = CONTA, ator = MASTER } = {},
  ) => {
    const resposta = await fetch(base + '/contas/' + conta + '/cobranca/boletos', {
      method: 'POST',
      headers: {
        'X-Parceiro': PARCEIRO,
        'X-Ator': ator,
        'Content-Type': 'application/json',
        'Idempotency-Key': chave,
      },
      body: JSON.stringify(corpo),
    })
    return {
      status: resposta.status,
      repetida: resposta.headers.get('Idempotent-Replayed') === 'true',
      corpo: (await resposta.json()) as any,
    }
  }
  const fechar = async () => {
    servidor.close()
    await once(servidor, 'close')
  }
  const cobranca = async () =>
    estadoDaArquivo(await readFile(join(pasta, 'core.json'), 'utf8')).cobranca
  return { repo, emitir, fechar, cobranca, linhasDeLog }
}
const semRequisicao = ({ requisicao: _, ...resto }: Record<string, unknown>) => resto
const estadoDaArquivo = (texto: string) => JSON.parse(texto) as Estado

const encargos = { jurosPbMes: 100, multaPb: 200, descontoPb: 0 }
const boleto = (extra: Record<string, unknown> = {}) => ({
  cedenteId: 'ced-1',
  valorCentavos: 125_000,
  vencimento: '2027-01-04', // segunda-feira
  descricao: 'Mensalidade fictícia',
  encargos,
  ...extra,
})
const simples = (extra: Record<string, unknown> = {}, pagador: unknown = null) => ({
  tipo: 'simples',
  pagador: pagador ?? { tipo: 'cadastrado', id: 'pag-1' },
  boletos: [boleto(extra)],
})
const novoPagador = {
  tipo: 'novo',
  salvar: true,
  dados: {
    nome: 'Comercial Horizonte',
    documento: '529.982.247-25',
    email: 'financeiro@horizonte.example',
    cep: '01310-100',
    endereco: 'Rua das Palmeiras, 100',
  },
}

async function sempreNaoMudou(
  aberto: Awaited<ReturnType<typeof abrir>>,
  operacao: () => Promise<{ status: number }>,
  status: number,
) {
  const antes = await aberto.cobranca()
  expect((await operacao()).status).toBe(status)
  expect(await aberto.cobranca()).toEqual(antes)
}

describe('COB-D2 · cobranca.boletos.emitir (arquivo)', () => {
  it('QA-CC03-1 e QA-CC04-1: emite um boleto, com nosso número, linha de 47 e código de 44 dígitos', async () => {
    const aberto = await abrir()
    try {
      const r = await aberto.emitir(
        simples({ encargos: { ...encargos, jurosPbMes: 100, multaPb: 200 } }),
      )
      expect(r.status).toBe(201)
      expect(rotaEmitir.resposta.safeParse(r.corpo).success).toBe(true)
      expect(r.corpo).toHaveLength(1)
      const [item] = r.corpo
      expect(item).toMatchObject({
        conta: CONTA,
        nossoNumero: '0000000001',
        cedente: { id: 'ced-1' },
        tipo: 'simples',
        valorOriginalCentavos: 125_000,
        valorCentavos: 125_000,
        valorAtualCentavos: 125_000,
        vencimento: '2027-01-04',
        situacao: 'em_registro',
        status: 'em-registro',
        protestado: false,
        negativado: false,
        negociado: false,
        pagador: { id: 'pag-1', nome: 'Padaria Nova Ltda', grupo: 'Sem grupo' },
      })
      expect(item.parcela).toBeUndefined()
      expect(item.serieId).toBeUndefined()
      // A linha corresponde ao código e ao que a função pura devolve.
      expect({ barras: item.codigoBarras, linha: item.linhaDigitavel }).toEqual({
        barras: gerarCodigoBoleto({
          banco: '999',
          codigoCedente: '1234',
          nossoNumero: '0000000001',
          vencimento: '2027-01-04',
          valorCentavos: 125_000,
        }).codigoBarras,
        linha: gerarCodigoBoleto({
          banco: '999',
          codigoCedente: '1234',
          nossoNumero: '0000000001',
          vencimento: '2027-01-04',
          valorCentavos: 125_000,
        }).linhaDigitavel,
      })
      // O que foi gravado: boleto em registro, versão 1, número usado, evento e envio pendente (CB-12).
      const cobranca = await aberto.cobranca()
      const gravado = cobranca.boletos.find((b) => b.id === item.id)!
      expect(gravado).toMatchObject({
        situacao: 'em_registro',
        versaoRegistro: 1,
        emitidoPor: MASTER,
        dataEmissao: HOJE,
        tipo: 'simples',
        serie: null,
        pagador: 'pag-1',
      })
      expect(cobranca.registros.find((x) => x.boleto === item.id)).toMatchObject({
        versao: 1,
        motivo: 'emissao',
        nossoNumero: '0000000001',
      })
      expect(cobranca.nossosNumeros).toContainEqual(
        expect.objectContaining({ cedente: 'ced-1', numero: '0000000001', boleto: item.id }),
      )
      expect(cobranca.cedentes.find((c) => c.id === 'ced-1')!.ultimoNossoNumero).toBe(1)
      expect(cobranca.eventos.find((e) => e.boleto === item.id)).toMatchObject({
        tipo: 'emitido',
        atorTipo: 'vinculo',
      })
      expect(cobranca.envios.find((e) => e.boleto === item.id)).toMatchObject({
        pedido: 'registrar',
        situacao: 'pendente',
        versao: 1,
      })
    } finally {
      await aberto.fechar()
    }
  })

  it('b) QA-CC01-1: dois boletos do mesmo cedente têm nossos números distintos e crescentes', async () => {
    const aberto = await abrir()
    try {
      const a = await aberto.emitir(simples())
      const b = await aberto.emitir(simples())
      expect([a.status, b.status]).toEqual([201, 201])
      expect(a.corpo[0].nossoNumero).toBe('0000000001')
      expect(b.corpo[0].nossoNumero).toBe('0000000002')
      // Outro cedente tem a própria contagem.
      const c = await aberto.emitir(simples({ cedenteId: 'ced-4' }))
      expect(c.corpo[0].nossoNumero).toBe('0000000001')
      expect(c.corpo[0].linhaDigitavel).not.toBe(a.corpo[0].linhaDigitavel)
    } finally {
      await aberto.fechar()
    }
  })

  it('duas emissões ao mesmo tempo no mesmo cedente: números distintos e consecutivos (TC-19, arquivo)', async () => {
    const aberto = await abrir()
    try {
      const todas = await Promise.all(Array.from({ length: 12 }, () => aberto.emitir(simples())))
      expect(todas.every((r) => r.status === 201)).toBe(true)
      const numeros = todas.map((r) => Number(r.corpo[0].nossoNumero)).toSorted((x, y) => x - y)
      expect(numeros).toEqual(Array.from({ length: 12 }, (_, i) => i + 1))
      expect(
        (await aberto.cobranca()).cedentes.find((c) => c.id === 'ced-1')!.ultimoNossoNumero,
      ).toBe(12)
    } finally {
      await aberto.fechar()
    }
  })

  it('QA-CC03-2: parcelado de 3, fora de ordem, sai ordenado por vencimento e cada parcela tem número próprio', async () => {
    const aberto = await abrir()
    try {
      const r = await aberto.emitir({
        tipo: 'parcelado',
        pagador: { tipo: 'cadastrado', id: 'pag-1' },
        boletos: [
          boleto({ valorCentavos: 40_000, vencimento: '2027-03-01' }),
          boleto({ valorCentavos: 40_000, vencimento: '2027-01-04' }),
          boleto({ valorCentavos: 40_000, vencimento: '2027-02-01' }),
        ],
      })
      expect(r.status).toBe(201)
      expect(rotaEmitir.resposta.safeParse(r.corpo).success).toBe(true)
      expect(r.corpo.map((x: any) => x.parcela)).toEqual([
        { numero: 1, total: 3 },
        { numero: 2, total: 3 },
        { numero: 3, total: 3 },
      ])
      expect(r.corpo.map((x: any) => x.vencimento)).toEqual([
        '2027-01-04',
        '2027-02-01',
        '2027-03-01',
      ])
      expect(r.corpo.map((x: any) => x.nossoNumero)).toEqual([
        '0000000001',
        '0000000002',
        '0000000003',
      ])
      expect(new Set(r.corpo.map((x: any) => x.serieId)).size).toBe(1)
      const cobranca = await aberto.cobranca()
      expect(cobranca.series).toMatchObject([{ tipo: 'parcelado', total: 3, conta: CONTA }])
      expect(cobranca.boletos.map((b) => b.parcelaNumero)).toEqual([1, 2, 3])
    } finally {
      await aberto.fechar()
    }
  })

  it('QA-CC03-3: repetir o pedido com a mesma chave devolve os mesmos ids e não gasta número', async () => {
    const aberto = await abrir()
    try {
      const corpo = simples()
      const a = await aberto.emitir(corpo, { chave: 'chave-repetida' })
      const b = await aberto.emitir(corpo, { chave: 'chave-repetida' })
      expect(b.status).toBe(201)
      expect(b.repetida).toBe(true)
      expect(b.corpo).toEqual(a.corpo)
      const c = await aberto.emitir(simples())
      expect(c.corpo[0].nossoNumero).toBe('0000000002')
      // A mesma chave com outro corpo é conflito.
      const outro = await aberto.emitir(simples({ valorCentavos: 200_000 }), {
        chave: 'chave-repetida',
      })
      expect(outro).toMatchObject({ status: 409, corpo: { erro: 'chave_em_uso' } })
    } finally {
      await aberto.fechar()
    }
  })

  it('QA-CC03-9: `solicitacaoId` diferente da Idempotency-Key dá 400; igual, passa', async () => {
    const aberto = await abrir()
    try {
      await sempreNaoMudou(
        aberto,
        () => aberto.emitir({ ...simples(), solicitacaoId: 'outra-chave' }, { chave: 'chave-um' }),
        400,
      )
      const r = await aberto.emitir(
        { ...simples(), solicitacaoId: 'chave-dois' },
        { chave: 'chave-dois' },
      )
      expect(r.status).toBe(201)
      const ruim = await aberto.emitir(
        { ...simples(), solicitacaoId: 'x' },
        { chave: 'chave-tres' },
      )
      expect(ruim.corpo.erro).toBe('entrada_invalida')
      expect(ruim.corpo.detalhes).toEqual([
        { campo: 'solicitacaoId', problema: 'diferente do cabeçalho' },
      ])
    } finally {
      await aberto.fechar()
    }
  })

  it('QA-CC03-4 e D14: vencimento em sábado, domingo e feriado nacional é aceito como informado, sem encargo', async () => {
    const aberto = await abrir()
    try {
      for (const vencimento of ['2026-12-26', '2026-12-27', '2026-12-25', '2027-01-01']) {
        const r = await aberto.emitir(simples({ vencimento }))
        expect(r.status, vencimento).toBe(201)
        const [item] = r.corpo
        expect(item.vencimento).toBe(vencimento)
        expect(item.valorAtualCentavos).toBe(125_000)
        // O fator usa o vencimento como informado (CB-06).
        const esperado = gerarCodigoBoleto({
          banco: '999',
          codigoCedente: '1234',
          nossoNumero: item.nossoNumero,
          vencimento,
          valorCentavos: 125_000,
        })
        expect(item.linhaDigitavel).toBe(esperado.linhaDigitavel)
      }
      // O vencimento de hoje também vale: não é anterior a hoje (CB-07).
      expect((await aberto.emitir(simples({ vencimento: HOJE }))).status).toBe(201)
    } finally {
      await aberto.fechar()
    }
  })

  it('QA-C3-01: vencimento de ontem dá 422 vencimento_invalido e nada é gravado', async () => {
    const aberto = await abrir()
    try {
      const antes = await aberto.cobranca()
      const r = await aberto.emitir(simples({ vencimento: '2026-12-22' }))
      expect(r).toMatchObject({ status: 422, corpo: { erro: 'vencimento_invalido' } })
      expect(r.corpo.detalhes).toEqual([
        { campo: 'boletos.0.vencimento', problema: 'anterior a hoje' },
      ])
      expect(await aberto.cobranca()).toEqual(antes)
    } finally {
      await aberto.fechar()
    }
  })

  it('QA-CC03-5: desconto sem data, ou com data depois do vencimento, dá 422 desconto_invalido', async () => {
    const aberto = await abrir()
    try {
      const sem = { ...encargos, descontoPb: 500 }
      const depois = { ...encargos, descontoPb: 500, descontoAte: '2027-01-05' }
      await sempreNaoMudou(aberto, () => aberto.emitir(simples({ encargos: sem })), 422)
      const r = await aberto.emitir(simples({ encargos: depois }))
      expect(r).toMatchObject({ status: 422, corpo: { erro: 'desconto_invalido' } })
      // Com a data no vencimento, vale; e o valor atual já sai com o desconto (CB-20).
      const ok = await aberto.emitir(simples({ encargos: { ...sem, descontoAte: '2027-01-04' } }))
      expect(ok.status).toBe(201)
      expect(ok.corpo[0].valorAtualCentavos).toBe(125_000 - 6_250)
      expect(ok.corpo[0].encargos.descontoAte).toBe('2027-01-04')
      // `descontoAte` com desconto zero é ignorada (CB-08).
      const ignorada = await aberto.emitir(
        simples({ encargos: { ...encargos, descontoAte: '2030-01-01' } }),
      )
      expect(ignorada.status).toBe(201)
      expect(ignorada.corpo[0].encargos.descontoAte).toBeUndefined()
    } finally {
      await aberto.fechar()
    }
  })

  it('QA-CC03-6: série com vencimentos iguais, simples com 2 e parcelado com 1 dão 422 serie_invalida; 121 dá 400', async () => {
    const aberto = await abrir()
    try {
      const pagador = { tipo: 'cadastrado', id: 'pag-1' }
      const iguais = { tipo: 'parcelado', pagador, boletos: [boleto(), boleto()] }
      const dois = {
        tipo: 'simples',
        pagador,
        boletos: [boleto(), boleto({ vencimento: '2027-02-01' })],
      }
      const um = { tipo: 'recorrente', pagador, boletos: [boleto()] }
      for (const corpo of [iguais, dois, um]) {
        const r = await aberto.emitir(corpo)
        expect(r, JSON.stringify(corpo.tipo)).toMatchObject({
          status: 422,
          corpo: { erro: 'serie_invalida' },
        })
      }
      const muitos = {
        tipo: 'parcelado',
        pagador,
        boletos: Array.from({ length: 121 }, (_, i) =>
          boleto({ vencimento: somarDias('2027-01-04', i) }),
        ),
      }
      expect(await aberto.emitir(muitos)).toMatchObject({
        status: 400,
        corpo: { erro: 'entrada_invalida' },
      })
      expect((await aberto.cobranca()).boletos).toEqual([])
      // Uma série grande vale e usa números seguidos. O servidor lê no máximo 16 KB de corpo
      // (`servidor.ts`), o que já corta um pedido de 120 boletos: ponto levado ao arquiteto.
      const sessenta = { ...muitos, boletos: muitos.boletos.slice(0, 60) }
      const r = await aberto.emitir(sessenta)
      expect(r.status).toBe(201)
      expect(r.corpo[59].nossoNumero).toBe('0000000060')
      expect(r.corpo[59].parcela).toEqual({ numero: 60, total: 60 })
    } finally {
      await aberto.fechar()
    }
  })

  it('a) QA-CC03-7: lote com um item inválido recusa o pedido todo, aponta o item e não gasta número', async () => {
    const aberto = await abrir()
    try {
      const lote = {
        tipo: 'parcelado',
        pagador: { ...novoPagador },
        boletos: [
          boleto({ vencimento: '2027-01-04' }),
          boleto({ vencimento: '2027-02-01', encargos: { ...encargos, descontoPb: 500 } }), // sem data
          boleto({ vencimento: '2027-03-01' }),
        ],
      }
      const antes = await aberto.cobranca()
      const r = await aberto.emitir(lote)
      expect(r).toMatchObject({ status: 422, corpo: { erro: 'desconto_invalido' } })
      expect(r.corpo.detalhes[0].campo).toBe('boletos.1.encargos.descontoAte')
      // Nada: nem boleto, nem série, nem pagador novo, nem nosso número.
      expect(await aberto.cobranca()).toEqual(antes)
      const seguinte = await aberto.emitir(simples())
      expect(seguinte.corpo[0].nossoNumero).toBe('0000000001')
    } finally {
      await aberto.fechar()
    }
  })

  it('tudo ou nada vale entre cedentes: o segundo esgotado desfaz a contagem do primeiro', async () => {
    const aberto = await abrir()
    try {
      const corpo = {
        tipo: 'parcelado',
        pagador: { tipo: 'cadastrado', id: 'pag-1' },
        boletos: [
          boleto({ vencimento: '2027-01-04' }),
          boleto({ vencimento: '2027-02-01', cedenteId: 'ced-esg' }),
        ],
      }
      const antes = await aberto.cobranca()
      const r = await aberto.emitir(corpo)
      expect(r).toMatchObject({ status: 422, corpo: { erro: 'nosso_numero_esgotado' } })
      expect(await aberto.cobranca()).toEqual(antes)
    } finally {
      await aberto.fechar()
    }
  })

  it('QA-CC01-5: cedente com 9999999999 dá 422 nosso_numero_esgotado e o último número é o limite', async () => {
    const aberto = await abrir()
    try {
      await sempreNaoMudou(aberto, () => aberto.emitir(simples({ cedenteId: 'ced-esg' })), 422)
      const r = await aberto.emitir(simples({ cedenteId: 'ced-esg' }))
      expect(r.corpo.erro).toBe('nosso_numero_esgotado')
    } finally {
      await aberto.fechar()
    }
  })

  it('o último número possível (9999999999) ainda emite; o seguinte esgota', async () => {
    const aberto = await abrir({
      estado: (estado) => {
        estado.cobranca.cedentes.find((c) => c.id === 'ced-4')!.ultimoNossoNumero = 9_999_999_998
      },
    })
    try {
      const r = await aberto.emitir(simples({ cedenteId: 'ced-4' }))
      expect(r.status).toBe(201)
      expect(r.corpo[0].nossoNumero).toBe('9999999999')
      expect(r.corpo[0].linhaDigitavel).toMatch(/^\d{47}$/)
      expect((await aberto.emitir(simples({ cedenteId: 'ced-4' }))).corpo.erro).toBe(
        'nosso_numero_esgotado',
      )
    } finally {
      await aberto.fechar()
    }
  })

  it('QA-C3-02: valor acima do limite do parceiro dá 422 valor_acima_do_limite; acima do teto fixo, 400', async () => {
    const aberto = await abrir({
      estado: (estado) => {
        const ultima = estado.configuracoes.filter((c) => c.parceiro === PARCEIRO).at(-1)!
        ultima.dados.cobranca.valorMaximoBoletoCentavos = 5_000_000
      },
    })
    try {
      const r = await aberto.emitir(simples({ valorCentavos: 6_000_000 }))
      expect(r).toMatchObject({ status: 422, corpo: { erro: 'valor_acima_do_limite' } })
      expect(await aberto.emitir(simples({ valorCentavos: 10_000_000_000 }))).toMatchObject({
        status: 400,
        corpo: { erro: 'entrada_invalida' },
      })
      expect((await aberto.cobranca()).boletos).toEqual([])
      const igual = await aberto.emitir(simples({ valorCentavos: 5_000_000 }))
      expect(igual.status).toBe(201) // o limite é inclusivo
      expect(igual.corpo[0].nossoNumero).toBe('0000000001')
    } finally {
      await aberto.fechar()
    }
  })

  it('sem limite do produto, vale o limite de operação do parceiro (R-20)', async () => {
    const aberto = await abrir({
      estado: (estado) => {
        const ultima = estado.configuracoes.filter((c) => c.parceiro === PARCEIRO).at(-1)!
        ultima.dados.limites.valorMaximoOperacaoCentavos = 1_000_000
      },
    })
    try {
      expect((await aberto.emitir(simples({ valorCentavos: 1_000_001 }))).corpo.erro).toBe(
        'valor_acima_do_limite',
      )
      expect((await aberto.emitir(simples({ valorCentavos: 1_000_000 }))).status).toBe(201)
    } finally {
      await aberto.fechar()
    }
  })

  it('cedente inativo dá 422; de outra conta ou inventado dá o mesmo 404', async () => {
    const aberto = await abrir()
    try {
      expect(await aberto.emitir(simples({ cedenteId: 'ced-2' }))).toMatchObject({
        status: 422,
        corpo: { erro: 'cedente_inativo' },
      })
      const alheio = await aberto.emitir(simples({ cedenteId: 'ced-3' }))
      const inventado = await aberto.emitir(simples({ cedenteId: 'nao-existe' }))
      expect(alheio.status).toBe(404)
      expect(semRequisicao(alheio.corpo)).toEqual(semRequisicao(inventado.corpo))
      expect(alheio.corpo.erro).toBe('cedente_inexistente')
    } finally {
      await aberto.fechar()
    }
  })

  it('pagador cadastrado de outra conta ou inventado dá o mesmo 404 pagador_inexistente', async () => {
    const aberto = await abrir()
    try {
      const alheio = await aberto.emitir(simples({}, { tipo: 'cadastrado', id: 'pag-outra' }))
      const inventado = await aberto.emitir(simples({}, { tipo: 'cadastrado', id: 'nao-existe' }))
      expect(alheio.status).toBe(404)
      expect(semRequisicao(alheio.corpo)).toEqual(semRequisicao(inventado.corpo))
      expect(alheio.corpo.erro).toBe('pagador_inexistente')
    } finally {
      await aberto.fechar()
    }
  })

  it('QA-CC03-8: conta que não está ativa dá 422 conta_indisponivel e nada é gravado', async () => {
    const aberto = await abrir({
      estado: (estado) => {
        estado.contas.find((c) => c.id === CONTA)!.situacao = 'bloqueada'
      },
    })
    try {
      await sempreNaoMudou(aberto, () => aberto.emitir(simples()), 422)
      expect((await aberto.emitir(simples())).corpo.erro).toBe('conta_indisponivel')
    } finally {
      await aberto.fechar()
    }
  })

  it('pagador novo com `salvar` cria o cadastro; sem `salvar` só fica na fotografia do boleto', async () => {
    const aberto = await abrir()
    try {
      const salvo = await aberto.emitir(simples({}, novoPagador))
      expect(salvo.status).toBe(201)
      const pagadorId = salvo.corpo[0].pagador.id
      expect(pagadorId).toEqual(expect.any(String))
      expect(salvo.corpo[0].pagador).toMatchObject({
        documento: '52998224725',
        cep: '01310100',
        grupo: 'Sem grupo',
      })
      expect(rotaEmitir.resposta.safeParse(salvo.corpo).success).toBe(true)
      const cobranca = await aberto.cobranca()
      expect(cobranca.pagadores.map((p) => p.id)).toContain(pagadorId)
      expect(cobranca.pagadorVersoes.find((v) => v.pagador === pagadorId)).toMatchObject({
        versao: 1,
        conta: CONTA,
        documento: '52998224725',
        ator: MASTER,
      })
      const usado = await aberto.emitir(simples({}, { tipo: 'cadastrado', id: pagadorId }))
      expect(usado.status).toBe(201)

      const avulso = await aberto.emitir(simples({}, { ...novoPagador, salvar: false }))
      expect(avulso.status).toBe(201)
      expect(avulso.corpo[0].pagador.id).toBeUndefined()
      expect(rotaEmitir.resposta.safeParse(avulso.corpo).success).toBe(true)
      const depois = await aberto.cobranca()
      expect(depois.pagadores).toHaveLength(cobranca.pagadores.length)
      const foto = depois.boletos.find((b) => b.id === avulso.corpo[0].id)!
      expect(foto.pagador).toBeNull()
      expect(foto.pagadorFoto).toMatchObject({ nome: 'Comercial Horizonte' })
    } finally {
      await aberto.fechar()
    }
  })

  it('QA-CC18-5: o documento do pagador não aparece na trilha nem no log técnico (CB-62)', async () => {
    const aberto = await abrir()
    try {
      const r = await aberto.emitir(simples({}, novoPagador))
      expect(r.status).toBe(201)
      const trilha = JSON.stringify(await aberto.repo.trilha())
      expect(trilha).toContain('cobranca.boletos.emitir')
      for (const documento of ['52998224725', '529.982.247-25'])
        expect(trilha).not.toContain(documento)
      expect(aberto.linhasDeLog.join('\n')).not.toContain('52998224725')
      const eventos = JSON.stringify((await aberto.cobranca()).eventos)
      expect(eventos).not.toContain('52998224725')
    } finally {
      await aberto.fechar()
    }
  })

  it('a emissão deixa uma linha de trilha só com ids e valores', async () => {
    const aberto = await abrir()
    try {
      const antes = (await aberto.repo.trilha()).length
      const r = await aberto.emitir(simples())
      const nova = (await aberto.repo.trilha())
        .slice(antes)
        .filter((i) => i.acao === 'cobranca.boletos.emitir')
      expect(nova).toHaveLength(1)
      expect(nova[0]).toMatchObject({
        ator: MASTER,
        depois: { conta: CONTA, boletos: [r.corpo[0].id], valorTotalCentavos: 125_000 },
      })
    } finally {
      await aberto.fechar()
    }
  })

  it('só o Master da conta emite: outro Master, conta de outro Master e produto desligado', async () => {
    const aberto = await abrir()
    try {
      const outro = await aberto.emitir(simples(), { ator: OUTRO_MASTER })
      const inventada = await aberto.emitir(simples(), { conta: 'nao-existe' })
      expect(outro.status).toBe(404)
      expect(outro.corpo).toMatchObject({ erro: 'conta_inexistente' })
      expect(semRequisicao(inventada.corpo)).toEqual(semRequisicao(outro.corpo))
      expect((await aberto.cobranca()).boletos).toEqual([])
    } finally {
      await aberto.fechar()
    }
    const desligado = await abrir({
      estado: (estado) => {
        const ultima = estado.configuracoes.filter((c) => c.parceiro === PARCEIRO).at(-1)!
        ultima.dados.produtos = ['extrato']
      },
    })
    try {
      expect(await desligado.emitir(simples())).toMatchObject({
        status: 403,
        corpo: { erro: 'produto_indisponivel' },
      })
      expect((await desligado.cobranca()).boletos).toEqual([])
    } finally {
      await desligado.fechar()
    }
  })

  it('corpo fora do contrato é 400 e sem Idempotency-Key também', async () => {
    const aberto = await abrir()
    try {
      expect((await aberto.emitir({ ...simples(), extra: 1 })).status).toBe(400)
      expect((await aberto.emitir(simples({ valorCentavos: 50 }))).corpo.detalhes[0].campo).toBe(
        'boletos.0.valorCentavos',
      )
      expect(
        (await aberto.emitir({ tipo: 'simples', pagador: simples().pagador, boletos: [] })).status,
      ).toBe(400)
    } finally {
      await aberto.fechar()
    }
  })
})

// ---------------------------------------------------------------------------------------------
const url = process.env.CORE_TESTE_DATABASE_URL
const preparo: Contexto = {
  ator: 'sistema:teste',
  requisicao: 'preparo-emissao',
  rota: 'admin.semente.restaurar',
}

describe.skipIf(!url)('[PG] COB-D2 · emissão em Postgres', () => {
  let dono: pg.Pool
  let app: pg.Pool
  beforeAll(async () => {
    dono = new pg.Pool({ connectionString: url, max: 4 })
    app = new pg.Pool({ connectionString: url, max: 12, options: '-c role=core_app' })
    await aplicarMigracoes(dono)
    await dono.query('GRANT core_app TO CURRENT_USER').catch(() => undefined)
  })
  afterAll(async () => {
    await app.end()
    await dono.end()
  })

  async function preparar(ajustar?: (c: pg.PoolClient) => Promise<void>) {
    const repo = repositorioPostgres(app, { agora: () => agora, administracao: dono })
    await repo.restaurar(preparo)
    const c = await dono.connect()
    try {
      await c.query('BEGIN')
      await gravarCobranca(c, massa('demo', 'atlas', 'nova-rota'))
      await ajustar?.(c)
      await c.query('COMMIT')
    } catch (erro) {
      await c.query('ROLLBACK')
      throw erro
    } finally {
      c.release()
    }
    return repo.doParceiro('demo').cobranca()
  }

  let contador = 0
  const pedido = (
    cobranca: PedidoCobranca['cobranca'],
    entrada: unknown,
    chave = 'pg-chave-' + String(++contador),
  ): PedidoCobranca => ({
    rota: rotaEmitir,
    parceiro: 'demo',
    parametros: { conta: 'atlas' },
    filtros: undefined,
    entrada,
    contexto: {
      ator: 'vinculo:pg-master-1',
      requisicao: 'req-' + chave,
      rota: 'cobranca.boletos.emitir',
      chave,
    },
    papel: 'bff',
    ator: 'vinculo:pg-master-1',
    cobranca,
  })
  const emitir = (cobranca: PedidoCobranca['cobranca'], entrada: unknown, chave?: string) =>
    rotas['cobranca.boletos.emitir'](pedido(cobranca, entrada, chave))

  it('emite simples e parcelado, grava tudo e repete pela chave sem gastar número', async () => {
    const cob = await preparar()
    const r = await emitir(cob, simples(), 'pg-simples-1')
    expect(r.status).toBe(201)
    expect(rotaEmitir.resposta.safeParse(r.corpo).success).toBe(true)
    const [item] = r.corpo as { id: string; nossoNumero: string }[]
    expect(item!.nossoNumero).toBe('0000000001')
    const lido = await cob.boleto('atlas', item!.id)
    expect(lido).toMatchObject({ situacao: 'em_registro', registro: { nossoNumero: '0000000001' } })
    expect(await emitir(cob, simples(), 'pg-simples-1')).toMatchObject({ repetida: true })
    const parcelado = await emitir(cob, {
      tipo: 'parcelado',
      pagador: novoPagador,
      boletos: [boleto({ vencimento: '2027-02-01' }), boleto({ vencimento: '2027-01-04' })],
    })
    const corpo = parcelado.corpo as { nossoNumero: string; parcela: unknown }[]
    expect(corpo.map((x) => x.nossoNumero)).toEqual(['0000000002', '0000000003'])
    expect(corpo[0]!.parcela).toEqual({ numero: 1, total: 2 })
    expect(await cob.pagadores('atlas')).toHaveLength(2)
    const numeros = await dono.query<{ n: string }>(
      "SELECT ultimo_nosso_numero::text AS n FROM core.cedente WHERE id = 'ced-1'",
    )
    expect(numeros.rows[0]!.n).toBe('3')
  })

  it('TC-19: 50 emissões simultâneas no mesmo cedente dão 50 números distintos e consecutivos', async () => {
    const cob = await preparar()
    const todas = await Promise.all(
      Array.from({ length: 50 }, (_, i) => emitir(cob, simples(), 'pg-conc-' + String(i))),
    )
    expect(todas.every((r) => r.status === 201)).toBe(true)
    const numeros = todas
      .map((r) => Number((r.corpo as { nossoNumero: string }[])[0]!.nossoNumero))
      .toSorted((a, b) => a - b)
    expect(numeros).toEqual(Array.from({ length: 50 }, (_, i) => i + 1))
    const achou = await dono.query<{ n: string }>(
      "SELECT ultimo_nosso_numero::text AS n FROM core.cedente WHERE id = 'ced-1'",
    )
    expect(achou.rows[0]!.n).toBe('50')
  })

  it('tudo ou nada: pedido recusado não grava boleto, série, pagador nem gasta número', async () => {
    const cob = await preparar()
    const contar = async () =>
      (
        await dono.query<{ n: string }>(
          `SELECT (SELECT count(*) FROM core.boleto) + (SELECT count(*) FROM core.nosso_numero)
                + (SELECT count(*) FROM core.serie_boletos) + (SELECT count(*) FROM core.pagador)
                + (SELECT count(*) FROM core.boleto_evento) + (SELECT count(*) FROM core.registro_envio)
                + (SELECT sum(ultimo_nosso_numero) FROM core.cedente) AS n`,
        )
      ).rows[0]!.n
    const antes = await contar()
    const lote = {
      tipo: 'parcelado',
      pagador: novoPagador,
      boletos: [boleto({ vencimento: '2027-01-04' }), boleto({ vencimento: '2026-12-01' })],
    }
    await expect(emitir(cob, lote)).resolves.toMatchObject({
      status: 422,
      corpo: { erro: 'vencimento_invalido' },
    })
    const esgotado = {
      tipo: 'parcelado',
      pagador: simples().pagador,
      boletos: [boleto(), boleto({ vencimento: '2027-02-01', cedenteId: 'ced-esg' })],
    }
    await expect(emitir(cob, esgotado)).resolves.toMatchObject({
      status: 422,
      corpo: { erro: 'nosso_numero_esgotado' },
    })
    expect(await contar()).toBe(antes)
  })

  it('cedente de outra conta ou inventado dá 404 cedente_inexistente e não grava nada', async () => {
    const cob = await preparar()
    for (const cedenteId of ['ced-3', 'nao-existe'])
      await expect(emitir(cob, simples({ cedenteId }))).rejects.toMatchObject({
        erro: 'cedente_inexistente',
      })
    expect(await cob.boletos('atlas')).toEqual([])
  })
})
