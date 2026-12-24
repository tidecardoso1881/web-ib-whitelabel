import { once } from 'node:events'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import pg from 'pg'
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { pagadorSchema } from '@ib/contratos/cobranca'
import { cedenteCoreSchema, rotasCoreV1 } from '@ib/contratos/core-fundacao'
import { carregarRotasDasFrentes } from '../src/cobranca/roteador.ts'
import {
  LIMITE_PAGADORES,
  filtrarPagadores,
  mascararDocumento,
  mascararEmail,
} from '../src/cobranca/cadastro/regras.ts'
import type { PagadorDaCobranca } from '../src/cobranca/repositorio.ts'
import { estadoSchema } from '../src/estado.ts'
import { aplicarMigracoes } from '../src/migracoes.ts'
import { inserirVinculoMaster } from '../src/postgres-escrita.ts'
import { repositorioLocal } from '../src/repositorio-arquivo.ts'
import { repositorioPostgres } from '../src/repositorio-postgres.ts'
import type { Contexto, RepositorioCore } from '../src/repositorio.ts'
import { estadoDaSemente } from '../src/semente.ts'
import { criarServidor, type LinhaLog, type OpcoesServidor } from '../src/servidor.ts'

// COB-C1 (cedentes pela retaguarda) e COB-C2 (pagadores e grupos pelo IB). Só dados fictícios. A mesma
// suíte roda contra o arquivo e contra o Postgres de teste (`CORE_TESTE_DATABASE_URL`, nunca o Supabase);
// os testes [PG] pulam sem ela, e no CI a falta reprova (teste em `src/repositorio.test.ts`).

const agora = new Date('2026-12-23T12:00:00Z')
const PARCEIRO = 'aurora-teste'
const CONTA = 'aurora-leitura-1-conta'
const MASTER = 'vinculo:massa-master-aurora-1'
const OUTRA_CONTA = 'aurora-leitura-2-conta'
const OUTRO_MASTER = 'vinculo:massa-master-aurora-2'
const COMETA = 'cometa-teste'
const CONTA_DO_COMETA = 'cometa-leitura-1-conta'
const MASTER_DO_COMETA = 'vinculo:massa-master-cometa-1'
const OPERADOR = 'operador:ana'

const DOC_PJ = '11222333000181'
const DOC_PF = '52998224725'
const pagadorPJ = {
  nome: 'Comercial Horizonte Ltda',
  documento: '11.222.333/0001-81',
  email: 'financeiro@horizonte.example',
  cep: '01310-100',
  endereco: 'Rua das Palmeiras, 100',
  telefone: '(11) 91234-5678',
}
const pagadorPF = {
  nome: 'Helena Prado',
  documento: '529.982.247-25',
  email: 'helena@exemplo.test',
  cep: '04538133',
  endereco: 'Avenida Fictícia, 50',
  telefone: '11 91234-5678',
}

const pastas: string[] = []
const fechamentos: (() => Promise<void>)[] = []
afterEach(async () => {
  for (const fechar of fechamentos.splice(0)) await fechar()
  for (const pasta of pastas.splice(0)) await rm(pasta, { recursive: true, force: true })
  vi.unstubAllEnvs()
})

interface Resposta {
  status: number
  corpo: any
  repetida: boolean
}
interface Inventario {
  cedentes: number
  pagadores: number
  versoes: number
  grupos: number
  trilha: number
}
interface Ambiente {
  repo: RepositorioCore
  logs: LinhaLog[]
  chamar(
    metodo: 'GET' | 'POST',
    caminho: string,
    corpo?: unknown,
    cabecalhos?: Record<string, string>,
  ): Promise<Resposta>
  /** Versões gravadas de um pagador, da primeira à última. */
  versoes(pagador: string): Promise<number[]>
  /** Tudo o que a trilha e a idempotência guardaram, em texto (CB-62). */
  guardado(): Promise<string>
  inventario(): Promise<Inventario>
}

let contadorDeChaves = 0
const chave = () => ({ 'Idempotency-Key': 'chave-cadastro-' + ++contadorDeChaves })
const ib = (ator = MASTER, parceiro = PARCEIRO) => ({ 'X-Parceiro': parceiro, 'X-Ator': ator })
const retaguarda = (parceiro = PARCEIRO) => ({ 'X-Parceiro': parceiro, 'X-Ator': OPERADOR })
const base = (conta = CONTA) => '/contas/' + conta + '/cobranca'
const admin = (conta = CONTA) => '/admin/contas/' + conta + '/cedentes'

async function abrirServidor(repo: RepositorioCore, opcoes: OpcoesServidor = {}) {
  const logs: LinhaLog[] = []
  const servidor = criarServidor(repo, {
    autenticacao: 'aviso',
    log: (linha) => logs.push(linha),
    ...opcoes,
  })
  servidor.listen(0, '127.0.0.1')
  await once(servidor, 'listening')
  const endereco = servidor.address()
  if (!endereco || typeof endereco === 'string') throw new Error('Porta indisponível.')
  fechamentos.push(async () => {
    servidor.close()
    await once(servidor, 'close')
  })
  const url = 'http://127.0.0.1:' + endereco.port + '/core/v1'
  const chamar: Ambiente['chamar'] = async (metodo, caminho, corpo, cabecalhos = {}) => {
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
      corpo: await resposta.json(),
      repetida: resposta.headers.get('Idempotent-Replayed') === 'true',
    }
  }
  return { logs, chamar }
}

async function ambienteEmArquivo(opcoes: OpcoesServidor = {}): Promise<Ambiente> {
  const pasta = await mkdtemp(join(tmpdir(), 'core-cadastro-'))
  pastas.push(pasta)
  await writeFile(
    join(pasta, 'core.json'),
    JSON.stringify(estadoDaSemente(agora, { massaLeitura: true, massaTef: true })),
  )
  const repo = repositorioLocal(pasta, { agora: () => agora })
  const { logs, chamar } = await abrirServidor(repo, opcoes)
  const estado = async () =>
    estadoSchema.parse(JSON.parse(await readFile(join(pasta, 'core.json'), 'utf8')))
  return {
    repo,
    logs,
    chamar,
    versoes: async (pagador) =>
      (await estado()).cobranca.pagadorVersoes
        .filter((item) => item.pagador === pagador)
        .map((item) => item.versao),
    guardado: async () => {
      const { trilha, idempotencia } = await estado()
      return JSON.stringify({ trilha, idempotencia })
    },
    inventario: async () => {
      const { cobranca } = await estado()
      return {
        cedentes: cobranca.cedentes.length,
        pagadores: cobranca.pagadores.length,
        versoes: cobranca.pagadorVersoes.length,
        grupos: cobranca.grupos.length,
        trilha: (await repo.trilha()).length,
      }
    },
  }
}

// ---------------------------------------------------------------------------------------------
describe('regras puras do cadastro', () => {
  it('máscara de documento (CB-62) e de e-mail: só o miolo, nunca o número inteiro', () => {
    expect(mascararDocumento('12345678909')).toBe('***.456.789-**')
    expect(mascararDocumento('123.456.789-09')).toBe('***.456.789-**')
    expect(mascararDocumento(DOC_PJ)).toBe('**.***.333/0001-**')
    expect(mascararDocumento(DOC_PJ)).not.toContain(DOC_PJ)
    expect(mascararEmail('financeiro@horizonte.example')).toBe('f***@horizonte.example')
  })

  const pagador = (n: number, extra: Partial<PagadorDaCobranca> = {}): PagadorDaCobranca => ({
    id: 'pag-' + n,
    conta: CONTA,
    versao: 1,
    nome: 'Pagador ' + n,
    documento: String(10_000_000_000 + n),
    email: 'p' + n + '@exemplo.test',
    telefone: null,
    cep: '01001000',
    endereco: 'Rua Fictícia, ' + n,
    grupo: null,
    criadoEm: '2026-12-20T10:00:00.000Z',
    ...extra,
  })

  it('a lista traz no máximo 100 pagadores, na ordem do cadastro', () => {
    const todos = Array.from({ length: 130 }, (_, n) => pagador(n))
    const lista = filtrarPagadores(todos, undefined)
    expect(lista).toHaveLength(LIMITE_PAGADORES)
    expect(lista[0]!.id).toBe('pag-0')
    expect(lista.at(-1)!.id).toBe('pag-99')
  })

  it('busca por nome sem acento nem maiúscula, por documento com ou sem pontuação, e filtro de grupo', () => {
    const lista = [
      pagador(1, { nome: 'Padaria São João', documento: DOC_PJ, grupo: 'Clientes' }),
      pagador(2, { nome: 'Helena Prado', documento: DOC_PF }),
    ]
    const ids = (filtros: { busca?: string; grupo?: string }) =>
      filtrarPagadores(lista, filtros).map((item) => item.id)
    expect(ids({ busca: 'sao joao' })).toEqual(['pag-1'])
    expect(ids({ busca: 'PRADO' })).toEqual(['pag-2'])
    expect(ids({ busca: '529.982' })).toEqual(['pag-2'])
    expect(ids({ busca: '11.222.333/0001-81' })).toEqual(['pag-1'])
    expect(ids({ busca: 'ninguem' })).toEqual([])
    expect(ids({ grupo: 'Clientes' })).toEqual(['pag-1'])
    // O rótulo do contrato para quem não tem grupo.
    expect(ids({ grupo: 'Sem grupo' })).toEqual(['pag-2'])
    expect(ids({ grupo: 'Clientes', busca: 'helena' })).toEqual([])
  })
})

describe('descoberta pelo roteador', () => {
  it('a frente de cadastro entrega as 8 rotas do contrato, todas de cobrança', async () => {
    const tabela = await carregarRotasDasFrentes()
    const minhas = [
      'admin.cobranca.cedentes.criar',
      'admin.cobranca.cedentes.situacao',
      'cobranca.pagadores.listar',
      'cobranca.pagadores.criar',
      'cobranca.pagadores.atualizar',
      'cobranca.grupos.listar',
      'cobranca.grupos.criar',
      'cobranca.grupos.adicionar',
    ]
    for (const id of minhas) {
      expect(tabela[id], id).toBeTypeOf('function')
      expect(
        rotasCoreV1.some((rota) => rota.id === id),
        id,
      ).toBe(true)
    }
  })
})

// ---------------------------------------------------------------------------------------------
/** A mesma lista de casos roda contra o arquivo e contra o Postgres. */
function suite(abrir: (opcoes?: OpcoesServidor) => Promise<Ambiente>) {
  async function criarCedente(a: Ambiente, corpo: Record<string, unknown> = {}, conta = CONTA) {
    return a.chamar(
      'POST',
      admin(conta),
      {
        nome: 'Padaria Fictícia',
        documento: DOC_PJ,
        codigoCedente: '1234',
        motivo: 'Cadastro inicial do cedente',
        ...corpo,
      },
      { ...retaguarda(), ...chave() },
    )
  }
  const criarPagador = (a: Ambiente, dados = pagadorPJ, grupo?: string, conta = CONTA) =>
    a.chamar(
      'POST',
      base(conta) + '/pagadores',
      { dados, ...(grupo !== undefined && { grupo }) },
      { ...ib(), ...chave() },
    )
  const criarGrupo = (a: Ambiente, nome: string, conta = CONTA, ator = MASTER) =>
    a.chamar('POST', base(conta) + '/grupos-de-pagadores', { nome }, { ...ib(ator), ...chave() })

  describe('cedentes pela retaguarda (COB-C1)', () => {
    it('QA-CC01: cria o cedente ativo, no formato do contrato, e deixa a trilha com o motivo', async () => {
      const a = await abrir()
      const r = await criarCedente(a)
      expect(r.status).toBe(201)
      const cedente = cedenteCoreSchema.parse(r.corpo)
      expect(cedente).toMatchObject({
        nome: 'Padaria Fictícia',
        conta: CONTA,
        codigoCedente: '1234',
        situacao: 'ativo',
      })
      // O documento do cedente não sai na resposta.
      expect(JSON.stringify(r.corpo)).not.toContain(DOC_PJ)
      const guardado = await a.repo.doParceiro(PARCEIRO).cobranca().cedente(CONTA, cedente.id)
      expect(guardado).toMatchObject({
        documento: DOC_PJ,
        ultimoNossoNumero: 0,
        situacao: 'ativo',
        criadoPor: OPERADOR,
      })
      const trilha = (await a.repo.trilha()).filter(
        (item) => item.acao === 'cobranca.cedente.criar',
      )
      expect(trilha).toHaveLength(1)
      expect(trilha[0]).toMatchObject({
        parceiro: PARCEIRO,
        ator: OPERADOR,
        motivo: 'Cadastro inicial do cedente',
        depois: {
          conta: CONTA,
          nome: 'Padaria Fictícia',
          codigoCedente: '1234',
          situacao: 'ativo',
        },
      })
      expect(JSON.stringify(trilha)).not.toContain(DOC_PJ)
    })

    it('QA-CC01-6: código já usado no parceiro dá 409 codigo_cedente_em_uso e nada é gravado', async () => {
      const a = await abrir()
      expect((await criarCedente(a)).status).toBe(201)
      const antes = await a.inventario()
      const repetido = await criarCedente(a, { nome: 'Outro nome' }, OUTRA_CONTA)
      expect(repetido).toMatchObject({ status: 409, corpo: { erro: 'codigo_cedente_em_uso' } })
      expect(await a.inventario()).toMatchObject({ cedentes: antes.cedentes, pagadores: 0 })
      // O código é do parceiro: outro parceiro usa o mesmo número.
      const outroParceiro = await a.chamar(
        'POST',
        admin(CONTA_DO_COMETA),
        { nome: 'Oficina Fictícia', documento: DOC_PF, codigoCedente: '1234', motivo: 'Cadastro' },
        { ...retaguarda(COMETA), ...chave() },
      )
      expect(outroParceiro.status).toBe(201)
    })

    it('criar em conta de outro parceiro ou que não existe dá 404 conta_inexistente, igual nos dois', async () => {
      const a = await abrir()
      const antes = await a.inventario()
      const deOutroParceiro = await criarCedente(a, { codigoCedente: '777' }, CONTA_DO_COMETA)
      const inventada = await criarCedente(a, { codigoCedente: '778' }, 'conta-inventada')
      for (const r of [deOutroParceiro, inventada])
        expect(r).toMatchObject({ status: 404, corpo: { erro: 'conta_inexistente' } })
      expect(deOutroParceiro.corpo.mensagem).toBe(inventada.corpo.mensagem)
      expect(await a.inventario()).toMatchObject({ cedentes: antes.cedentes })
    })

    it('entrada fora do contrato dá 400 e nada é gravado', async () => {
      const a = await abrir()
      const antes = await a.inventario()
      for (const corpo of [
        { documento: '123' },
        { codigoCedente: 'abc' },
        { motivo: '' },
        { extra: 1 },
      ])
        expect(await criarCedente(a, corpo)).toMatchObject({
          status: 400,
          corpo: { erro: 'entrada_invalida' },
        })
      expect(await a.inventario()).toEqual(antes)
    })

    it('QA-CC01-3: ativa e inativa o cedente, e situação igual não deixa trilha', async () => {
      const a = await abrir()
      const { id } = (await criarCedente(a)).corpo
      const situacao = (valor: 'ativo' | 'inativo') =>
        a.chamar(
          'POST',
          admin() + '/' + id + '/situacao',
          { situacao: valor },
          { ...retaguarda(), ...chave(), 'X-Motivo': encodeURIComponent('Pedido do cliente') },
        )
      const inativo = await situacao('inativo')
      expect(inativo.status).toBe(200)
      expect(cedenteCoreSchema.parse(inativo.corpo)).toMatchObject({ id, situacao: 'inativo' })
      const cob = a.repo.doParceiro(PARCEIRO).cobranca()
      expect(await cob.cedente(CONTA, id)).toMatchObject({ situacao: 'inativo' })
      const trilhaDaSituacao = async () =>
        (await a.repo.trilha()).filter((item) => item.acao === 'cobranca.cedente.situacao')
      expect(await trilhaDaSituacao()).toEqual([
        expect.objectContaining({
          ator: OPERADOR,
          motivo: 'Pedido do cliente',
          antes: { situacao: 'ativo' },
          depois: expect.objectContaining({ situacao: 'inativo', conta: CONTA }),
        }),
      ])
      // Pedir a mesma situação de novo: 200, sem mudar nada e sem outra linha de trilha.
      expect((await situacao('inativo')).status).toBe(200)
      expect(await trilhaDaSituacao()).toHaveLength(1)
      expect((await situacao('ativo')).status).toBe(200)
      expect(await cob.cedente(CONTA, id)).toMatchObject({ situacao: 'ativo' })
      expect(await trilhaDaSituacao()).toHaveLength(2)
    })

    it('QA-CC01-4 e QA-CC18-3: cedente de outra conta, de outro parceiro ou inventado dá o mesmo 404', async () => {
      const a = await abrir()
      const proprio = (await criarCedente(a)).corpo.id as string
      const deOutraConta = (
        await criarCedente(a, { codigoCedente: '2', nome: 'Oficina' }, OUTRA_CONTA)
      ).corpo.id as string
      const doCometa = (
        await a.chamar(
          'POST',
          admin(CONTA_DO_COMETA),
          { nome: 'Cometa', documento: DOC_PJ, codigoCedente: '3', motivo: 'Cadastro' },
          { ...retaguarda(COMETA), ...chave() },
        )
      ).corpo.id as string
      const situacao = (id: string, parceiro = PARCEIRO, conta = CONTA) =>
        a.chamar(
          'POST',
          admin(conta) + '/' + id + '/situacao',
          { situacao: 'inativo' },
          { ...retaguarda(parceiro), ...chave() },
        )
      const corpos = [
        await situacao(deOutraConta), // outra conta do mesmo parceiro
        await situacao(doCometa), // cedente de outro parceiro, na minha conta
        await situacao('cedente-inventado'),
        await situacao(proprio, COMETA, CONTA_DO_COMETA), // o meu, visto pelo outro parceiro
      ]
      for (const r of corpos)
        expect(r).toMatchObject({ status: 404, corpo: { erro: 'cedente_inexistente' } })
      expect(
        new Set(corpos.map((r) => JSON.stringify({ e: r.corpo.erro, m: r.corpo.mensagem }))).size,
      ).toBe(1)
      // Conta de outro parceiro no caminho: a conta é que não aparece.
      expect(await situacao(doCometa, PARCEIRO, CONTA_DO_COMETA)).toMatchObject({
        status: 404,
        corpo: { erro: 'conta_inexistente' },
      })
      // Nenhum dos três foi tocado.
      const cobAurora = a.repo.doParceiro(PARCEIRO).cobranca()
      expect(await cobAurora.cedente(CONTA, proprio)).toMatchObject({ situacao: 'ativo' })
      expect(await cobAurora.cedente(OUTRA_CONTA, deOutraConta)).toMatchObject({
        situacao: 'ativo',
      })
      expect(
        await a.repo.doParceiro(COMETA).cobranca().cedente(CONTA_DO_COMETA, doCometa),
      ).toMatchObject({
        situacao: 'ativo',
      })
    })

    it('chave repetida devolve a mesma resposta e não cria outro cedente; outro corpo com a chave dá 409', async () => {
      const a = await abrir()
      const cabecalhos = { ...retaguarda(), 'Idempotency-Key': 'chave-fixa-cedente' }
      const corpo = { nome: 'Padaria', documento: DOC_PJ, codigoCedente: '9', motivo: 'Cadastro' }
      const primeira = await a.chamar('POST', admin(), corpo, cabecalhos)
      const segunda = await a.chamar('POST', admin(), corpo, cabecalhos)
      expect(primeira).toMatchObject({ status: 201, repetida: false })
      expect(segunda).toMatchObject({ status: 201, repetida: true, corpo: primeira.corpo })
      expect((await a.inventario()).cedentes).toBe(1)
      const outro = await a.chamar('POST', admin(), { ...corpo, codigoCedente: '10' }, cabecalhos)
      expect(outro).toMatchObject({ status: 409, corpo: { erro: 'chave_em_uso' } })
    })
  })

  describe('token na rota da retaguarda (QA-C3-09)', () => {
    const tokens = { bff: ['token-do-bff'], retaguarda: ['token-da-retaguarda'] }

    it('o token do BFF na rota da retaguarda dá 401, deixa o rastro e não grava nada', async () => {
      const a = await abrir({ autenticacao: 'exigir', tokens })
      const antes = await a.inventario()
      const corpo = { nome: 'Padaria', documento: DOC_PJ, codigoCedente: '5', motivo: 'Cadastro' }
      const doBff = { ...retaguarda(), ...chave(), Authorization: 'Bearer token-do-bff' }
      expect(await a.chamar('POST', admin(), corpo, doBff)).toMatchObject({
        status: 401,
        corpo: { erro: 'nao_autenticado' },
      })
      const semToken = await a.chamar('POST', admin(), corpo, { ...retaguarda(), ...chave() })
      expect(semToken.status).toBe(401)
      const outraRota = await a.chamar(
        'POST',
        admin() + '/qualquer/situacao',
        { situacao: 'inativo' },
        { ...doBff, ...chave() },
      )
      expect(outraRota.status).toBe(401)
      const depois = await a.inventario()
      expect(depois).toMatchObject({ cedentes: antes.cedentes })
      const recusas = (await a.repo.trilha()).filter((item) => item.acao === 'seguranca.recusa')
      expect(recusas.length).toBeGreaterThanOrEqual(2)
      expect(recusas[0]).toMatchObject({
        parceiro: PARCEIRO,
        ator: OPERADOR,
        depois: { rota: 'admin.cobranca.cedentes.criar', erro: 'nao_autenticado' },
      })
      // Com o token da retaguarda a mesma chamada passa.
      const certo = await a.chamar('POST', admin(), corpo, {
        ...retaguarda(),
        ...chave(),
        Authorization: 'Bearer token-da-retaguarda',
      })
      expect(certo.status).toBe(201)
    })

    it('o token da retaguarda não abre as rotas do IB: Master é pelo X-Ator', async () => {
      const a = await abrir({ autenticacao: 'exigir', tokens })
      const doBff = { ...ib(), Authorization: 'Bearer token-do-bff' }
      expect(
        (await a.chamar('GET', base() + '/grupos-de-pagadores', undefined, doBff)).status,
      ).toBe(200)
      const daRetaguarda = { ...retaguarda(), Authorization: 'Bearer token-da-retaguarda' }
      expect(
        await a.chamar('GET', base() + '/grupos-de-pagadores', undefined, daRetaguarda),
      ).toMatchObject({ status: 404, corpo: { erro: 'conta_inexistente' } })
    })
  })

  describe('pagadores (COB-C2)', () => {
    it('QA-CC02-1: cria o pagador na versão 1, no formato do contrato, com documento e CEP só com dígitos', async () => {
      const a = await abrir()
      const r = await criarPagador(a)
      expect(r.status).toBe(201)
      const pagador = pagadorSchema.parse(r.corpo)
      expect(pagador).toMatchObject({
        nome: 'Comercial Horizonte Ltda',
        documento: DOC_PJ,
        email: 'financeiro@horizonte.example',
        cep: '01310100',
        endereco: 'Rua das Palmeiras, 100',
        telefone: '(11) 91234-5678',
        grupo: 'Sem grupo',
      })
      expect(await a.versoes(pagador.id)).toEqual([1])
      const cob = a.repo.doParceiro(PARCEIRO).cobranca()
      expect(await cob.pagador(CONTA, pagador.id)).toMatchObject({
        versao: 1,
        documento: DOC_PJ,
        grupo: null,
      })
      // CPF e CNPJ valem do mesmo jeito, e o documento não é único na conta (filiais, D7-09).
      expect((await criarPagador(a, pagadorPF)).status).toBe(201)
      expect(
        (await criarPagador(a, { ...pagadorPJ, email: 'filial@horizonte.example' })).status,
      ).toBe(201)
      expect(await cob.pagadores(CONTA)).toHaveLength(3)
    })

    it('QA-CC02-3: documento com dígito inválido dá 400 entrada_invalida, sem eco do número e sem gravar', async () => {
      const a = await abrir()
      const antes = await a.inventario()
      for (const documento of ['11.222.333/0001-82', '529.982.247-26', '11111111111']) {
        const r = await criarPagador(a, { ...pagadorPJ, documento })
        expect(r.status, documento).toBe(400)
        expect(r.corpo.erro).toBe('entrada_invalida')
        expect(r.corpo.detalhes).toEqual([expect.objectContaining({ campo: 'dados.documento' })])
        const texto = JSON.stringify(r.corpo)
        expect(texto).not.toContain(documento)
        expect(texto).not.toContain(documento.replace(/\D/g, ''))
      }
      expect(await a.inventario()).toEqual(antes)
    })

    it('grupo que não existe na criação dá 404 grupo_inexistente e nada é gravado', async () => {
      const a = await abrir()
      const antes = await a.inventario()
      expect(await criarPagador(a, pagadorPJ, 'Nao existe')).toMatchObject({
        status: 404,
        corpo: { erro: 'grupo_inexistente' },
      })
      // Só a recusa fica na trilha (uma linha, sem dado do pagador).
      expect(await a.inventario()).toEqual({ ...antes, trilha: antes.trilha + 1 })
      expect((await a.repo.trilha()).at(-1)).toMatchObject({
        acao: 'cobranca.recusar',
        depois: { rota: 'cobranca.pagadores.criar', erro: 'grupo_inexistente' },
      })
      await criarGrupo(a, 'Clientes SP')
      const comGrupo = await criarPagador(a, pagadorPJ, 'Clientes SP')
      expect(comGrupo).toMatchObject({ status: 201, corpo: { grupo: 'Clientes SP' } })
    })

    it('atualizar grava uma versão nova, mantém o grupo se ele não vem e guarda as versões antigas', async () => {
      const a = await abrir()
      await criarGrupo(a, 'Clientes SP')
      await criarGrupo(a, 'Fornecedores')
      const { id } = (await criarPagador(a, pagadorPJ, 'Clientes SP')).corpo
      const cob = a.repo.doParceiro(PARCEIRO).cobranca()
      const atualizar = (corpo: unknown, pagador = id, conta = CONTA, ator = MASTER) =>
        a.chamar('POST', base(conta) + '/pagadores/' + pagador + '/atualizacao', corpo, {
          ...ib(ator),
          ...chave(),
        })
      const novoEndereco = await atualizar({
        dados: { ...pagadorPJ, endereco: 'Rua Nova, 200', cep: '04538-133' },
      })
      expect(novoEndereco.status).toBe(200)
      expect(pagadorSchema.parse(novoEndereco.corpo)).toMatchObject({
        id,
        endereco: 'Rua Nova, 200',
        cep: '04538133',
        grupo: 'Clientes SP',
      })
      expect(await a.versoes(id)).toEqual([1, 2])
      expect(await cob.pagador(CONTA, id)).toMatchObject({ versao: 2, endereco: 'Rua Nova, 200' })
      const outroGrupo = await atualizar({ dados: pagadorPJ, grupo: 'Fornecedores' })
      expect(outroGrupo).toMatchObject({ status: 200, corpo: { grupo: 'Fornecedores' } })
      expect(await a.versoes(id)).toEqual([1, 2, 3])
      // Grupo inexistente e pagador de outra conta: 404 e nenhuma versão nova.
      expect(await atualizar({ dados: pagadorPJ, grupo: 'Nao existe' })).toMatchObject({
        status: 404,
        corpo: { erro: 'grupo_inexistente' },
      })
      expect(await a.versoes(id)).toEqual([1, 2, 3])
      const trilha = (await a.repo.trilha()).filter(
        (item) => item.acao === 'cobranca.pagador.salvar',
      )
      expect(trilha).toHaveLength(3)
      expect(trilha.at(-2)).toMatchObject({
        antes: { versao: 1 },
        depois: { versao: 2, campos: ['cep', 'endereco'] },
      })
    })

    it('QA-CC02-6 e QA-CC18-3: pagador de outra conta, de outro parceiro ou inventado dá o mesmo 404', async () => {
      const a = await abrir()
      const { id } = (await criarPagador(a)).corpo
      const doCometa = (
        await a.chamar(
          'POST',
          base(CONTA_DO_COMETA) + '/pagadores',
          { dados: pagadorPF },
          { ...ib(MASTER_DO_COMETA, COMETA), ...chave() },
        )
      ).corpo.id as string
      const atualizar = (pagador: string, conta: string, ator: string, parceiro = PARCEIRO) =>
        a.chamar(
          'POST',
          base(conta) + '/pagadores/' + pagador + '/atualizacao',
          { dados: { ...pagadorPJ, endereco: 'Invasão, 1' } },
          { ...ib(ator, parceiro), ...chave() },
        )
      const tentativas = [
        await atualizar(id, OUTRA_CONTA, OUTRO_MASTER), // pagador da conta vizinha, mesmo parceiro
        await atualizar(doCometa, CONTA, MASTER), // pagador de outro parceiro
        await atualizar('pagador-inventado', CONTA, MASTER),
        await atualizar(id, CONTA_DO_COMETA, MASTER_DO_COMETA, COMETA), // o meu, pedido pelo outro parceiro
      ]
      for (const r of tentativas)
        expect(r).toMatchObject({ status: 404, corpo: { erro: 'pagador_inexistente' } })
      expect(
        new Set(tentativas.map((r) => JSON.stringify({ e: r.corpo.erro, m: r.corpo.mensagem })))
          .size,
      ).toBe(1)
      expect(await a.versoes(id)).toEqual([1])
      expect(await a.versoes(doCometa)).toEqual([1])
      // A lista de cada conta só mostra os seus.
      const lista = (conta: string, ator: string, parceiro = PARCEIRO) =>
        a.chamar('GET', base(conta) + '/pagadores', undefined, ib(ator, parceiro))
      expect((await lista(OUTRA_CONTA, OUTRO_MASTER)).corpo).toEqual([])
      expect(
        (await lista(CONTA_DO_COMETA, MASTER_DO_COMETA, COMETA)).corpo.map((p: any) => p.id),
      ).toEqual([doCometa])
      // Pagador do outro parceiro nunca aparece na conta do Master dele.
      expect(await a.repo.doParceiro(COMETA).cobranca().pagador(CONTA_DO_COMETA, id)).toBeNull()
    })

    it('Master de outra conta (D1) recebe 404 conta_inexistente no cadastro', async () => {
      const a = await abrir()
      const antes = await a.inventario()
      expect(
        await a.chamar(
          'POST',
          base() + '/pagadores',
          { dados: pagadorPJ },
          { ...ib(OUTRO_MASTER), ...chave() },
        ),
      ).toMatchObject({ status: 404, corpo: { erro: 'conta_inexistente' } })
      expect(await a.inventario()).toMatchObject({
        pagadores: antes.pagadores,
        versoes: antes.versoes,
      })
    })

    it('a lista busca por nome e por documento, filtra por grupo e só mostra a versão vigente', async () => {
      const a = await abrir()
      await criarGrupo(a, 'Clientes SP')
      const horizonte = (await criarPagador(a, pagadorPJ, 'Clientes SP')).corpo.id as string
      const helena = (await criarPagador(a, pagadorPF)).corpo.id as string
      await a.chamar(
        'POST',
        base() + '/pagadores/' + helena + '/atualizacao',
        { dados: { ...pagadorPF, nome: 'Helena Prado Souza' } },
        { ...ib(), ...chave() },
      )
      const listar = async (consulta = '') =>
        (await a.chamar('GET', base() + '/pagadores' + consulta, undefined, ib())).corpo.map(
          (p: any) => p.id,
        ) as string[]
      expect(await listar()).toEqual([horizonte, helena])
      expect(await listar('?busca=horizonte')).toEqual([horizonte])
      expect(await listar('?busca=SOUZA')).toEqual([helena])
      expect(await listar('?busca=529.982.247')).toEqual([helena])
      expect(await listar('?busca=11222333000181')).toEqual([horizonte])
      expect(await listar('?grupo=Clientes%20SP')).toEqual([horizonte])
      expect(await listar('?grupo=Sem%20grupo')).toEqual([helena])
      const r = await a.chamar('GET', base() + '/pagadores?busca=Helena', undefined, ib())
      expect(r.corpo).toEqual([expect.objectContaining({ id: helena, nome: 'Helena Prado Souza' })])
      for (const item of r.corpo) pagadorSchema.parse(item)
    })

    it('chave repetida devolve o mesmo pagador por inteiro, sem outra versão (CB-62)', async () => {
      const a = await abrir()
      const cabecalhos = { ...ib(), 'Idempotency-Key': 'chave-fixa-pagador' }
      const corpo = { dados: pagadorPJ }
      const primeira = await a.chamar('POST', base() + '/pagadores', corpo, cabecalhos)
      const segunda = await a.chamar('POST', base() + '/pagadores', corpo, cabecalhos)
      expect(primeira).toMatchObject({ status: 201, repetida: false })
      expect(segunda).toMatchObject({ status: 201, repetida: true })
      expect(segunda.corpo).toEqual(primeira.corpo)
      expect(pagadorSchema.parse(segunda.corpo).documento).toBe(DOC_PJ)
      expect(await a.versoes(primeira.corpo.id)).toEqual([1])
      // A mesma chave para outro pedido (outra conta, outro Master) não é repetição: 409, sem gravar.
      const outraConta = await a.chamar('POST', base(OUTRA_CONTA) + '/pagadores', corpo, {
        ...ib(OUTRO_MASTER),
        'Idempotency-Key': 'chave-fixa-pagador',
      })
      expect(outraConta).toMatchObject({ status: 409, corpo: { erro: 'chave_em_uso' } })
      expect(await a.repo.doParceiro(PARCEIRO).cobranca().pagadores(OUTRA_CONTA)).toEqual([])
    })

    it('CB-62: o documento do pagador não aparece em claro na trilha, na idempotência nem no log; a guardada vai mascarada', async () => {
      const a = await abrir()
      await criarGrupo(a, 'Clientes SP')
      const { id } = (await criarPagador(a, pagadorPJ, 'Clientes SP')).corpo
      await criarPagador(a, pagadorPF)
      await a.chamar(
        'POST',
        base() + '/pagadores/' + id + '/atualizacao',
        { dados: { ...pagadorPJ, nome: 'Comercial Horizonte Matriz' } },
        { ...ib(), ...chave() },
      )
      await a.chamar(
        'POST',
        base() + '/pagadores',
        { dados: { ...pagadorPF, documento: '529.982.247-26' } },
        {
          ...ib(),
          ...chave(),
        },
      )
      const guardado = await a.guardado()
      const log = JSON.stringify(a.logs)
      for (const documento of [DOC_PJ, DOC_PF, pagadorPJ.documento, pagadorPF.documento]) {
        expect(guardado, documento).not.toContain(documento)
        expect(log, documento).not.toContain(documento)
      }
      // O e-mail também vai mascarado na trilha.
      expect(guardado).not.toContain(pagadorPJ.email)
      expect(guardado).toContain('**.***.333/0001-**')
      expect(guardado).toContain('***.982.247-**')
      expect(guardado).toContain('f***@horizonte.example')
    })
  })

  describe('grupos (COB-C2)', () => {
    it('QA-CC02-4: cria o grupo e o mesmo nome de novo dá 409 grupo_existente', async () => {
      const a = await abrir()
      const primeiro = await criarGrupo(a, 'Clientes SP')
      expect(primeiro).toMatchObject({ status: 201, corpo: 'Clientes SP' })
      const antes = await a.inventario()
      const segundo = await criarGrupo(a, 'Clientes SP')
      expect(segundo).toMatchObject({ status: 409, corpo: { erro: 'grupo_existente' } })
      expect((await a.inventario()).grupos).toBe(antes.grupos)
      // O grupo é da conta: outra conta usa o mesmo nome.
      expect(await criarGrupo(a, 'Clientes SP', OUTRA_CONTA, OUTRO_MASTER)).toMatchObject({
        status: 201,
      })
      const trilha = (await a.repo.trilha()).filter((item) => item.acao === 'cobranca.grupo.criar')
      expect(trilha).toHaveLength(2)
      expect(trilha[0]).toMatchObject({
        ator: MASTER,
        depois: { conta: CONTA, nome: 'Clientes SP' },
      })
    })

    it('a lista de grupos é da conta e vem em ordem de nome', async () => {
      const a = await abrir()
      for (const nome of ['Prestadores', 'Atacado', 'Álamo']) await criarGrupo(a, nome)
      await criarGrupo(a, 'De outra conta', OUTRA_CONTA, OUTRO_MASTER)
      const r = await a.chamar('GET', base() + '/grupos-de-pagadores', undefined, ib())
      expect(r).toMatchObject({ status: 200, corpo: ['Álamo', 'Atacado', 'Prestadores'] })
    })

    it('adicionar põe os pagadores no grupo, devolve todos e só grava versão de quem mudou', async () => {
      const a = await abrir()
      await criarGrupo(a, 'Clientes SP')
      const horizonte = (await criarPagador(a, pagadorPJ, 'Clientes SP')).corpo.id as string
      const helena = (await criarPagador(a, pagadorPF)).corpo.id as string
      const adicionar = (ids: string[], grupo = 'Clientes SP', conta = CONTA, ator = MASTER) =>
        a.chamar(
          'POST',
          base(conta) + '/grupos-de-pagadores/' + encodeURIComponent(grupo) + '/pagadores',
          { ids },
          { ...ib(ator), ...chave() },
        )
      // `helena` repetida no pedido conta uma vez; `horizonte` já está no grupo.
      const r = await adicionar([helena, horizonte, helena])
      expect(r.status).toBe(200)
      expect(r.corpo.map((p: any) => p.id)).toEqual([horizonte, helena])
      for (const item of r.corpo) expect(pagadorSchema.parse(item).grupo).toBe('Clientes SP')
      expect(await a.versoes(horizonte)).toEqual([1])
      expect(await a.versoes(helena)).toEqual([1, 2])
      const trilha = (await a.repo.trilha()).filter(
        (item) => item.acao === 'cobranca.grupo.atribuir',
      )
      expect(trilha).toEqual([
        expect.objectContaining({
          depois: expect.objectContaining({ conta: CONTA, nome: 'Clientes SP', ids: [helena] }),
        }),
      ])
      // Nada mudou de novo: 200, sem versão nova e sem outra linha de trilha.
      expect((await adicionar([helena])).status).toBe(200)
      expect(await a.versoes(helena)).toEqual([1, 2])
      expect(
        (await a.repo.trilha()).filter((item) => item.acao === 'cobranca.grupo.atribuir'),
      ).toHaveLength(1)
    })

    it('adicionar é tudo ou nada: grupo inexistente ou pagador de outra conta dá 404 e nada muda', async () => {
      const a = await abrir()
      await criarGrupo(a, 'Clientes SP')
      const meu = (await criarPagador(a)).corpo.id as string
      const doVizinho = (
        await a.chamar(
          'POST',
          base(OUTRA_CONTA) + '/pagadores',
          { dados: pagadorPF },
          { ...ib(OUTRO_MASTER), ...chave() },
        )
      ).corpo.id as string
      const antes = await a.inventario()
      const adicionar = (ids: string[], grupo: string) =>
        a.chamar(
          'POST',
          base() + '/grupos-de-pagadores/' + encodeURIComponent(grupo) + '/pagadores',
          { ids },
          { ...ib(), ...chave() },
        )
      expect(await adicionar([meu], 'Nao existe')).toMatchObject({
        status: 404,
        corpo: { erro: 'grupo_inexistente' },
      })
      for (const ids of [
        [meu, doVizinho],
        [meu, 'pagador-inventado'],
      ])
        expect(await adicionar(ids, 'Clientes SP')).toMatchObject({
          status: 404,
          corpo: { erro: 'pagador_inexistente' },
        })
      expect(await a.inventario()).toMatchObject({ versoes: antes.versoes })
      expect(await a.versoes(meu)).toEqual([1])
      expect(await a.versoes(doVizinho)).toEqual([1])
    })

    it('adicionar com chave repetida devolve os mesmos pagadores, por inteiro', async () => {
      const a = await abrir()
      await criarGrupo(a, 'Clientes SP')
      const helena = (await criarPagador(a, pagadorPF)).corpo.id as string
      const cabecalhos = { ...ib(), 'Idempotency-Key': 'chave-fixa-grupo' }
      const caminho = base() + '/grupos-de-pagadores/Clientes%20SP/pagadores'
      const primeira = await a.chamar('POST', caminho, { ids: [helena] }, cabecalhos)
      const segunda = await a.chamar('POST', caminho, { ids: [helena] }, cabecalhos)
      expect(segunda).toMatchObject({ status: 200, repetida: true })
      expect(segunda.corpo).toEqual(primeira.corpo)
      expect(pagadorSchema.parse(segunda.corpo[0]).documento).toBe(DOC_PF)
      expect(await a.versoes(helena)).toEqual([1, 2])
    })
  })

  describe('escritas ao mesmo tempo', () => {
    it('quatro atualizações do mesmo pagador viram quatro versões seguidas, sem perder nenhuma', async () => {
      const a = await abrir()
      const { id } = (await criarPagador(a)).corpo
      const respostas = await Promise.all(
        [1, 2, 3, 4].map((n) =>
          a.chamar(
            'POST',
            base() + '/pagadores/' + id + '/atualizacao',
            { dados: { ...pagadorPJ, endereco: 'Rua Concorrente, ' + n } },
            { ...ib(), ...chave() },
          ),
        ),
      )
      expect(respostas.map((r) => r.status)).toEqual([200, 200, 200, 200])
      expect(await a.versoes(id)).toEqual([1, 2, 3, 4, 5])
    })

    it('dois cadastros do mesmo código de cedente ao mesmo tempo: um 201 e um 409', async () => {
      const a = await abrir()
      const respostas = await Promise.all(
        [CONTA, OUTRA_CONTA].map((conta) => criarCedente(a, { codigoCedente: '42' }, conta)),
      )
      expect(respostas.map((r) => r.status).toSorted()).toEqual([201, 409])
      expect((await a.inventario()).cedentes).toBe(1)
    })
  })
}

describe('cadastro da cobrança em arquivo', () => {
  suite(ambienteEmArquivo)
})

// ---------------------------------------------------------------------------------------------
const url = process.env.CORE_TESTE_DATABASE_URL
const preparo: Contexto = {
  ator: 'sistema:teste',
  requisicao: 'preparo-cadastro',
  rota: 'admin.semente.restaurar',
}

describe.skipIf(!url)('[PG] cadastro da cobrança no Postgres de teste', () => {
  let dono: pg.Pool
  let app: pg.Pool

  beforeAll(async () => {
    dono = new pg.Pool({ connectionString: url, max: 4 })
    app = new pg.Pool({ connectionString: url, max: 10, options: '-c role=core_app' })
    // Banco novo (CI) ainda não tem o schema `core`: aplica as migrações (idempotente, sem DROP),
    // como os demais arquivos [PG]. Os arquivos rodam um por vez (`fileParallelism: false`).
    await aplicarMigracoes(dono)
    await dono.query('GRANT core_app TO CURRENT_USER').catch(() => undefined)
  })
  afterAll(async () => {
    await app.end()
    await dono.end()
  })

  const contar = async (tabela: string) =>
    Number((await dono.query<{ n: string }>(`SELECT count(*) AS n FROM core.${tabela}`)).rows[0]!.n)
  const texto = async (tabela: string) =>
    (
      await dono.query<{ j: string }>(
        `SELECT coalesce(json_agg(t), '[]'::json)::text AS j FROM core.${tabela} t`,
      )
    ).rows[0]!.j

  async function ambienteEmPostgres(opcoes: OpcoesServidor = {}): Promise<Ambiente> {
    // Contas, Masters e parceiros do QA vêm da semente de leitura, a mesma do arquivo.
    vi.stubEnv('CORE_SEMENTE_LEITURA', '1')
    const repo = repositorioPostgres(app, { agora: () => agora, administracao: dono })
    await repo.restaurar(preparo)
    // `restaurar` não grava os vínculos de Master; sem eles a conta não aparece a ninguém (D1) e toda
    // rota do IB responde 404. Entram os mesmos vínculos da semente do arquivo, como no teste da base.
    for (const vinculo of estadoDaSemente(agora).vinculosMaster)
      await inserirVinculoMaster(dono, vinculo)
    const { logs, chamar } = await abrirServidor(repo, opcoes)
    return {
      repo,
      logs,
      chamar,
      versoes: async (pagador) =>
        (
          await dono.query<{ versao: number }>(
            'SELECT versao FROM core.pagador_versao WHERE pagador_id = $1 ORDER BY versao',
            [pagador],
          )
        ).rows.map((linha) => linha.versao),
      guardado: async () =>
        JSON.stringify({
          trilha: await texto('trilha'),
          idempotencia: await texto('idempotencia'),
        }),
      inventario: async () => ({
        cedentes: await contar('cedente'),
        pagadores: await contar('pagador'),
        versoes: await contar('pagador_versao'),
        grupos: await contar('grupo_pagadores'),
        trilha: (await repo.trilha()).length,
      }),
    }
  }

  suite(ambienteEmPostgres)

  it('os dados novos respeitam o banco: sem DELETE, e a versão antiga continua lá', async () => {
    const a = await ambienteEmPostgres()
    const { id } = (
      await a.chamar('POST', base() + '/pagadores', { dados: pagadorPJ }, { ...ib(), ...chave() })
    ).corpo
    await a.chamar(
      'POST',
      base() + '/pagadores/' + id + '/atualizacao',
      { dados: { ...pagadorPJ, endereco: 'Rua Nova, 200' } },
      { ...ib(), ...chave() },
    )
    const versoes = await dono.query<{ versao: number; endereco: string; documento: string }>(
      'SELECT versao, endereco, documento FROM core.pagador_versao WHERE pagador_id = $1 ORDER BY versao',
      [id],
    )
    expect(versoes.rows).toEqual([
      { versao: 1, endereco: 'Rua das Palmeiras, 100', documento: DOC_PJ },
      { versao: 2, endereco: 'Rua Nova, 200', documento: DOC_PJ },
    ])
  })
})
