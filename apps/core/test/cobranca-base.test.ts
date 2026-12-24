import { once } from 'node:events'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import pg from 'pg'
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest'
import { rotasCoreV1, type RotaCore } from '@ib/contratos/core-fundacao'
import { aplicarMigracoes, lerMigracoes } from '../src/migracoes.ts'
import {
  carregarRotasDasFrentes,
  ehRotaDeCobranca,
  ehRotaPublica,
  rotearCobranca,
  type ApoioDoRoteador,
  type ManipuladorCobranca,
  type PedidoCobranca,
  type TabelaDeRotas,
} from '../src/cobranca/roteador.ts'
import { cobrancaEmArquivo } from '../src/cobranca/arquivo.ts'
import { cobrancaEmPostgres } from '../src/cobranca/postgres.ts'
import { estadoCobrancaSchema, type EstadoCobranca } from '../src/cobranca/estado.ts'
import { gravarCobranca } from '../src/cobranca/postgres-semente.ts'
import type { CobrancaDoParceiro } from '../src/cobranca/repositorio.ts'
import { estadoSchema } from '../src/estado.ts'
import { repositorioLocal } from '../src/repositorio-arquivo.ts'
import { repositorioPostgres } from '../src/repositorio-postgres.ts'
import type { Contexto, RepositorioCore } from '../src/repositorio.ts'
import { estadoDaSemente } from '../src/semente.ts'
import { criarServidor } from '../src/servidor.ts'

// COB-BASE: a base da cobrança no Core. Só dados fictícios. Os testes [PG] usam o banco descartável
// de `CORE_TESTE_DATABASE_URL` (nunca o Supabase) e pulam sem ela; no CI a falta reprova (teste em
// `src/repositorio.test.ts`).

const agora = new Date('2026-12-23T12:00:00Z')
const PARCEIRO = 'aurora-teste'
const CONTA = 'aurora-leitura-1-conta'
const OUTRA_CONTA = 'aurora-leitura-2-conta'
const MASTER = 'vinculo:massa-master-aurora-1'
const OUTRO_MASTER = 'vinculo:massa-master-aurora-2'
const CONTA_EM_ABERTURA = 'tef-l-09-conta'
const MASTER_EM_ABERTURA = 'vinculo:massa-master-tef-l-09'
const CONTA_DO_COMETA = 'cometa-leitura-1-conta'

const ids = (itens: readonly { id: string }[]) => itens.map((item) => item.id)
const rota = (id: string): RotaCore => rotasCoreV1.find((item) => item.id === id)!

/** Cobrança fictícia de uma conta: dois cedentes (um em outra conta), um pagador com 2 versões, 2 boletos. */
function massa(parceiro: string, conta: string, outraConta: string): EstadoCobranca {
  const t = '2026-12-20T10:00:00.000Z'
  const foto = { nome: 'Padaria Nova Ltda', documento: '11222333000181', grupo: 'Clientes' }
  const boleto = (id: string, situacao: string, versaoRegistro: number) => ({
    id,
    parceiro,
    conta,
    cedente: 'ced-1',
    tipo: 'simples',
    pagador: 'pag-1',
    pagadorFoto: foto,
    descricao: 'Mensalidade fictícia',
    valorOriginalCentavos: 15_000,
    jurosPbMes: 100,
    multaPb: 200,
    descontoPb: 0,
    situacao,
    versaoRegistro,
    emitidoPor: 'vinculo:teste',
    solicitacao: 'sol-' + id,
    dataEmissao: '2026-12-20',
    emitidoEm: t,
    atualizadoEm: t,
  })
  const registro = (id: string, versao: number, numero: string, barras: string, valor: number) => ({
    boleto: id,
    versao,
    parceiro,
    cedente: 'ced-1',
    nossoNumero: numero,
    valorCentavos: valor,
    vencimento: versao === 1 ? '2027-01-10' : '2027-01-20',
    linhaDigitavel: '1'.repeat(47),
    codigoBarras: barras.repeat(44),
    motivo: versao === 1 ? 'emissao' : 'prorrogacao',
    criadoEm: t,
  })
  return estadoCobrancaSchema.parse({
    cedentes: [
      {
        id: 'ced-1',
        parceiro,
        conta,
        nome: 'Padaria Fictícia',
        documento: '11222333000181',
        codigoCedente: '1234',
        ultimoNossoNumero: 2,
        situacao: 'ativo',
        criadoPor: 'operador:ana',
        criadoEm: t,
      },
      {
        id: 'ced-2',
        parceiro,
        conta: outraConta,
        nome: 'Oficina Fictícia',
        documento: '22333444000155',
        codigoCedente: '5678',
        situacao: 'inativo',
        criadoPor: 'operador:ana',
        criadoEm: t,
      },
    ],
    grupos: [{ conta, nome: 'Clientes', parceiro, criadoPor: 'vinculo:teste', criadoEm: t }],
    pagadores: [{ id: 'pag-1', parceiro, conta, criadoEm: t }],
    pagadorVersoes: [
      {
        pagador: 'pag-1',
        versao: 1,
        parceiro,
        conta,
        nome: 'Padaria Velha Ltda',
        documento: '11222333000181',
        email: 'contato@exemplo.test',
        cep: '01001000',
        endereco: 'Rua Fictícia, 10',
        ator: 'vinculo:teste',
        criadoEm: t,
      },
      {
        pagador: 'pag-1',
        versao: 2,
        parceiro,
        conta,
        nome: 'Padaria Nova Ltda',
        documento: '11222333000181',
        email: 'contato@exemplo.test',
        telefone: '11999990000',
        cep: '01001000',
        endereco: 'Rua Fictícia, 10',
        grupo: 'Clientes',
        ator: 'vinculo:teste',
        criadoEm: t,
      },
    ],
    boletos: [boleto('bol-1', 'aberto', 2), boleto('bol-2', 'em_registro', 1)],
    nossosNumeros: [
      { cedente: 'ced-1', numero: '0000000001', parceiro, boleto: 'bol-1', criadoEm: t },
      { cedente: 'ced-1', numero: '0000000002', parceiro, boleto: 'bol-2', criadoEm: t },
    ],
    registros: [
      registro('bol-1', 1, '0000000001', '1', 15_000),
      registro('bol-1', 2, '0000000001', '2', 14_000),
      registro('bol-2', 1, '0000000002', '3', 15_000),
    ],
    eventos: [
      {
        seq: 1,
        boleto: 'bol-1',
        parceiro,
        tipo: 'emitido',
        descricao: 'Boleto emitido',
        atorTipo: 'vinculo',
        atorId: 'teste',
        quando: t,
      },
    ],
    envios: [
      {
        id: 'env-1',
        parceiro,
        boleto: 'bol-2',
        versao: 1,
        pedido: 'registrar',
        situacao: 'pendente',
        proximaTentativaEm: t,
        criadoEm: t,
      },
    ],
    feriados: [
      { data: '2027-01-01', nome: 'Confraternização Universal' },
      { data: '2026-12-25', nome: 'Natal' },
    ],
  })
}

const pastas: string[] = []
afterEach(async () => {
  for (const pasta of pastas.splice(0)) await rm(pasta, { recursive: true, force: true })
})

/** Repositório em arquivo com a massa de leitura e de TEF (masters, conta em abertura) e a cobrança. */
async function repositorioComMassa(cobranca = massa(PARCEIRO, CONTA, OUTRA_CONTA)) {
  const pasta = await mkdtemp(join(tmpdir(), 'core-cobranca-'))
  pastas.push(pasta)
  const estado = estadoDaSemente(agora, { massaLeitura: true, massaTef: true })
  estado.cobranca = cobranca
  await writeFile(join(pasta, 'core.json'), JSON.stringify(estado))
  return { pasta, repo: repositorioLocal(pasta, { agora: () => agora }) }
}

const arquivoDe = async (pasta: string) => readFile(join(pasta, 'core.json'), 'utf8')

// ---------------------------------------------------------------------------------------------
describe('estado da cobrança no arquivo', () => {
  it('arquivo de antes da base continua legível: o campo `cobranca` nasce vazio', () => {
    const { cobranca: _fora, ...antigo } = estadoDaSemente(agora)
    const lido = estadoSchema.parse(JSON.parse(JSON.stringify(antigo)))
    expect(lido.cobranca).toEqual(estadoCobrancaSchema.parse({}))
    expect(lido.cobranca.boletos).toEqual([])
    expect(lido.cobranca.feriados).toEqual([])
  })

  it('a semente nasce com a cobrança vazia e gerar duas vezes dá o mesmo estado', () => {
    const semente = estadoDaSemente(agora, { massaLeitura: true, massaTef: true })
    expect(semente.cobranca.cedentes).toEqual([])
    expect(estadoDaSemente(agora, { massaLeitura: true, massaTef: true })).toEqual(semente)
  })

  it('o estado com cobrança sobrevive a escrever e ler o arquivo', () => {
    const cheio = massa(PARCEIRO, CONTA, OUTRA_CONTA)
    expect(estadoCobrancaSchema.parse(JSON.parse(JSON.stringify(cheio)))).toEqual(cheio)
  })
})

// ---------------------------------------------------------------------------------------------
describe('rotas da cobrança pelo servidor (sem efeito até as frentes)', () => {
  async function abrir() {
    const { pasta, repo } = await repositorioComMassa()
    const servidor = criarServidor(repo, { autenticacao: 'aviso', log: () => undefined })
    servidor.listen(0, '127.0.0.1')
    await once(servidor, 'listening')
    const endereco = servidor.address()
    if (!endereco || typeof endereco === 'string') throw new Error('Porta indisponível.')
    const base = 'http://127.0.0.1:' + endereco.port + '/core/v1'
    const chamar = async (
      metodo: 'GET' | 'POST',
      caminho: string,
      corpo?: unknown,
      cabecalhos: Record<string, string> = {},
    ) => {
      const resposta = await fetch(base + caminho, {
        method: metodo,
        headers: {
          'X-Parceiro': PARCEIRO,
          'X-Ator': MASTER,
          ...(corpo !== undefined && { 'Content-Type': 'application/json' }),
          ...cabecalhos,
        },
        ...(corpo !== undefined && { body: JSON.stringify(corpo) }),
      })
      return { status: resposta.status, corpo: (await resposta.json()) as Record<string, unknown> }
    }
    const fechar = async () => {
      servidor.close()
      await once(servidor, 'close')
    }
    return { pasta, repo, chamar, fechar }
  }

  it('b) rota ainda sem manipulador responde a de rota sem efeito e não grava nada', async () => {
    const { pasta, repo, chamar, fechar } = await abrir()
    try {
      // O arquivo só é reescrito por uma gravação: se nada mudou, o conteúdo é o mesmo.
      await repo.saude()
      const antes = await arquivoDe(pasta)
      const trilhaAntes = (await repo.trilha()).length
      const base = '/contas/' + CONTA + '/cobranca'
      const leituras = ['/cedentes', '/pagadores', '/grupos-de-pagadores']
      for (const caminho of leituras)
        expect(await chamar('GET', base + caminho), caminho).toMatchObject({
          status: 404,
          corpo: { erro: 'nao_encontrado' },
        })
      const escrita = await chamar(
        'POST',
        base + '/boletos',
        {
          tipo: 'simples',
          pagador: { tipo: 'cadastrado', id: 'pag-1' },
          boletos: [
            {
              cedenteId: 'ced-1',
              valorCentavos: 15_000,
              vencimento: '2027-01-30',
              descricao: 'Mensalidade',
              encargos: { jurosPbMes: 100, multaPb: 200, descontoPb: 0 },
            },
          ],
        },
        { 'Idempotency-Key': 'chave-emissao-1' },
      )
      expect(escrita).toMatchObject({ status: 404, corpo: { erro: 'nao_encontrado' } })
      const cedente = await chamar(
        'POST',
        '/admin/contas/' + CONTA + '/cedentes',
        {},
        {
          'Idempotency-Key': 'chave-cedente-1',
          'X-Ator': 'operador:ana',
        },
      )
      expect(cedente.status).toBe(400) // o servidor valida o corpo antes de rotear
      expect(await arquivoDe(pasta)).toBe(antes)
      expect((await repo.trilha()).length).toBe(trilhaAntes)
    } finally {
      await fechar()
    }
  })

  it('a) as rotas de Contas seguem respondendo como antes', async () => {
    const { chamar, fechar } = await abrir()
    try {
      const conta = await chamar('GET', '/contas/' + CONTA)
      expect(conta.status).toBe(200)
      expect(conta.corpo).toMatchObject({ id: CONTA })
    } finally {
      await fechar()
    }
  })

  it('o contrato traz as 13 rotas de cobrança e todas passam pelo desvio', () => {
    const daCobranca = rotasCoreV1.filter((item) => ehRotaDeCobranca(item.id))
    expect(daCobranca).toHaveLength(13)
    expect(ehRotaPublica('publico.links.obter')).toBe(true)
    expect(ehRotaPublica('cobranca.cedentes')).toBe(false)
    expect(ehRotaDeCobranca('contas.obter')).toBe(false)
    expect(ehRotaDeCobranca('admin.boletos.listar')).toBe(false)
  })
})

// ---------------------------------------------------------------------------------------------
describe('roteador da cobrança', () => {
  const ok: ManipuladorCobranca = async () => ({ status: 200, corpo: { ok: true } })
  const quemChama = (id: string): TabelaDeRotas => ({ [id]: ok })

  async function montar() {
    const { repo } = await repositorioComMassa()
    const dono = repo.doParceiro(PARCEIRO)
    const apoio: ApoioDoRoteador = {
      configuracao: () => dono.configuracao(),
      registrarTrilha: (entrada) => repo.registrarTrilha(entrada),
    }
    const pedido = (
      id: string,
      extra: Partial<Omit<PedidoCobranca, 'cobranca'>> = {},
      rotaDoPedido: RotaCore = rota(id),
    ) => ({
      rota: rotaDoPedido,
      parceiro: PARCEIRO,
      parametros: { conta: CONTA },
      filtros: undefined,
      entrada: undefined,
      contexto: { ator: MASTER, requisicao: 'req-1', rota: id } satisfies Contexto,
      papel: 'bff' as const,
      ator: MASTER,
      cobranca: () => dono.cobranca(),
      ...extra,
    })
    return { repo, apoio, pedido }
  }

  it('entrega ao manipulador da frente quando o Master vinculado pede a própria conta', async () => {
    const { apoio, pedido } = await montar()
    const resposta = await rotearCobranca(
      pedido('cobranca.cedentes'),
      apoio,
      quemChama('cobranca.cedentes'),
    )
    expect(resposta).toEqual({ status: 200, corpo: { ok: true } })
  })

  it('QA-CC18-6: parceiro sem o produto cobrança recebe 403 produto_indisponivel', async () => {
    const { apoio, pedido } = await montar()
    const semProduto: ApoioDoRoteador = {
      ...apoio,
      configuracao: async () => {
        const vigente = await apoio.configuracao()
        return { ...vigente, dados: { ...vigente.dados, produtos: ['extrato'] } }
      },
    }
    await expect(
      rotearCobranca(pedido('cobranca.cedentes'), semProduto, quemChama('cobranca.cedentes')),
    ).rejects.toMatchObject({ erro: 'produto_indisponivel', status: 403 })
    // A retaguarda não depende do produto (SDD-07, 4).
    const admin = pedido('admin.cobranca.cedentes.criar', {
      papel: 'retaguarda',
      ator: 'operador:ana',
    })
    await expect(
      rotearCobranca(admin, semProduto, quemChama('admin.cobranca.cedentes.criar')),
    ).resolves.toMatchObject({ status: 200 })
  })

  it('D1: conta de outro Master, em abertura, de outro parceiro, sem ator ou inexistente dá 404 igual', async () => {
    const { apoio, pedido } = await montar()
    const tabela = quemChama('cobranca.cedentes')
    const tentativas: Partial<Omit<PedidoCobranca, 'cobranca'>>[] = [
      { parametros: { conta: OUTRA_CONTA } }, // Master de outra conta
      { parametros: { conta: CONTA_EM_ABERTURA }, ator: MASTER_EM_ABERTURA }, // própria, mas em abertura
      { parametros: { conta: CONTA_DO_COMETA } }, // conta de outro parceiro
      { ator: undefined }, // sem X-Ator
      { parametros: { conta: 'nao-existe' } },
      { papel: 'retaguarda', ator: 'operador:ana' }, // token da retaguarda não é Master
      { ator: OUTRO_MASTER },
    ]
    const corpos = []
    for (const extra of tentativas) {
      const erro = await rotearCobranca(pedido('cobranca.cedentes', extra), apoio, tabela).catch(
        (e: unknown) => e,
      )
      expect(erro, JSON.stringify(extra)).toMatchObject({ erro: 'conta_inexistente', status: 404 })
      corpos.push(JSON.stringify({ erro: (erro as Error).message }))
    }
    expect(new Set(corpos).size).toBe(1)
  })

  it('rota sem manipulador: 404 nao_encontrado, antes de qualquer conferência e sem trilha', async () => {
    const { repo, apoio, pedido } = await montar()
    const antes = (await repo.trilha()).length
    await expect(
      rotearCobranca(
        pedido('cobranca.grupos.criar', { parametros: { conta: OUTRA_CONTA } }),
        apoio,
        {},
      ),
    ).rejects.toMatchObject({ erro: 'nao_encontrado' })
    expect((await repo.trilha()).length).toBe(antes)
  })

  it('recusa em rota de escrita deixa rastro na trilha; em leitura, não', async () => {
    const { repo, apoio, pedido } = await montar()
    const antes = (await repo.trilha()).length
    const contexto = { ator: MASTER, requisicao: 'req-recusa', rota: 'cobranca.grupos.criar' }
    await expect(
      rotearCobranca(
        pedido('cobranca.grupos.criar', { contexto, parametros: { conta: OUTRA_CONTA } }),
        apoio,
        quemChama('cobranca.grupos.criar'),
      ),
    ).rejects.toMatchObject({ erro: 'conta_inexistente' })
    await expect(
      rotearCobranca(
        pedido('cobranca.cedentes', { parametros: { conta: OUTRA_CONTA } }),
        apoio,
        quemChama('cobranca.cedentes'),
      ),
    ).rejects.toMatchObject({ erro: 'conta_inexistente' })
    const novas = (await repo.trilha()).slice(antes)
    expect(novas).toHaveLength(1)
    expect(novas[0]).toMatchObject({
      acao: 'cobranca.recusar',
      parceiro: PARCEIRO,
      ator: MASTER,
      requisicao: 'req-recusa',
      depois: { rota: 'cobranca.grupos.criar', erro: 'conta_inexistente' },
    })
    expect(JSON.stringify(novas[0])).not.toContain(OUTRA_CONTA)
  })

  it('D7: leitura da retaguarda exige X-Motivo e registra o acesso na trilha', async () => {
    const { repo, apoio, pedido } = await montar()
    const leitura: RotaCore = {
      ...rota('cobranca.cedentes'),
      id: 'admin.cobranca.teste',
      admin: true,
    }
    const tabela = quemChama('admin.cobranca.teste')
    const base = {
      papel: 'retaguarda' as const,
      ator: 'operador:ana',
      contexto: { ator: 'operador:ana', requisicao: 'req-admin', rota: leitura.id },
    }
    const antes = (await repo.trilha()).length
    await expect(
      rotearCobranca(pedido(leitura.id, base, leitura), apoio, tabela),
    ).rejects.toMatchObject({ erro: 'entrada_invalida', status: 400 })
    expect((await repo.trilha()).length).toBe(antes)
    const comMotivo = {
      ...base,
      contexto: { ...base.contexto, motivo: 'Atendimento do chamado 42' },
    }
    await expect(
      rotearCobranca(pedido(leitura.id, comMotivo, leitura), apoio, tabela),
    ).resolves.toMatchObject({ status: 200 })
    expect((await repo.trilha()).slice(antes)).toEqual([
      expect.objectContaining({
        acao: 'acesso_dado_cliente',
        ator: 'operador:ana',
        motivo: 'Atendimento do chamado 42',
        depois: { rota: 'admin.cobranca.teste' },
      }),
    ])
  })

  it('devolve a marca de resposta repetida ao servidor', async () => {
    const { apoio, pedido } = await montar()
    const repetida: ManipuladorCobranca = async () => ({ status: 201, corpo: {}, repetida: true })
    await expect(
      rotearCobranca(pedido('cobranca.grupos.criar'), apoio, { 'cobranca.grupos.criar': repetida }),
    ).resolves.toMatchObject({ repetida: true })
  })
})

// ---------------------------------------------------------------------------------------------
describe('descoberta das frentes (`cobranca/<frente>/rotas.ts`)', () => {
  async function pastaComFrentes(arquivos: Record<string, string>) {
    const pasta = await mkdtemp(join(tmpdir(), 'core-frentes-'))
    pastas.push(pasta)
    for (const [nome, conteudo] of Object.entries(arquivos)) {
      await mkdir(join(pasta, nome, '..'), { recursive: true })
      await writeFile(join(pasta, nome), conteudo)
    }
    return pasta
  }
  const frente = (...ids: string[]) =>
    'export const rotas = {' +
    ids.map((id) => `'${id}': async () => ({ status: 200, corpo: '${id}' })`).join(',') +
    '}\n'

  it('o diretório real carrega: todo id da tabela é rota de cobrança', async () => {
    const tabela = await carregarRotasDasFrentes()
    for (const id of Object.keys(tabela)) expect(ehRotaDeCobranca(id), id).toBe(true)
  })

  it('junta as rotas de todas as frentes, ignorando pasta sem rotas.ts', async () => {
    const pasta = await pastaComFrentes({
      'cadastro/rotas.ts': frente('cobranca.cedentes'),
      'emissao/rotas.ts': frente('cobranca.boletos.emitir', 'admin.cobranca.cedentes.criar'),
      'carteira/outro.ts': 'export {}\n',
    })
    const tabela = await carregarRotasDasFrentes(pasta)
    expect(Object.keys(tabela).toSorted()).toEqual([
      'admin.cobranca.cedentes.criar',
      'cobranca.boletos.emitir',
      'cobranca.cedentes',
    ])
  })

  it('id repetido entre frentes, id de fora da cobrança e módulo sem `rotas` derrubam o carregamento', async () => {
    const repetido = await pastaComFrentes({
      'a/rotas.ts': frente('cobranca.cedentes'),
      'b/rotas.ts': frente('cobranca.cedentes'),
    })
    await expect(carregarRotasDasFrentes(repetido)).rejects.toThrow('cobranca.cedentes')
    const forasteiro = await pastaComFrentes({ 'a/rotas.ts': frente('contas.obter') })
    await expect(carregarRotasDasFrentes(forasteiro)).rejects.toThrow('não é rota de cobrança')
    const vazio = await pastaComFrentes({ 'a/rotas.ts': 'export const outra = 1\n' })
    await expect(carregarRotasDasFrentes(vazio)).rejects.toThrow('exportar `rotas`')
  })
})

// ---------------------------------------------------------------------------------------------
/** Leituras comuns: a mesma lista de casos roda contra o arquivo e contra o Postgres. */
function suiteLeituras(
  abrir: () => Promise<{
    cob: CobrancaDoParceiro
    conta: string
    outraConta: string
    master: string
    outroMaster: string
  }>,
) {
  it('contaDoMaster: só o Master vinculado, e sempre a mesma recusa', async () => {
    const { cob, conta, outraConta, master, outroMaster } = await abrir()
    await expect(cob.contaDoMaster(conta, master)).resolves.toMatchObject({ id: conta })
    for (const [alvo, ator] of [
      [conta, outroMaster],
      [conta, undefined],
      [conta, 'operador:ana'],
      [outraConta, master],
      ['nao-existe', master],
    ] as const)
      await expect(cob.contaDoMaster(alvo, ator), alvo + ' ' + ator).rejects.toMatchObject({
        erro: 'conta_inexistente',
        status: 404,
      })
  })

  it('cedentes: só os da conta, e cedente de outra conta não aparece', async () => {
    const { cob, conta, outraConta } = await abrir()
    expect(ids(await cob.cedentes(conta))).toEqual(['ced-1'])
    expect(await cob.cedentes(conta)).toEqual([
      expect.objectContaining({
        nome: 'Padaria Fictícia',
        codigoCedente: '1234',
        ultimoNossoNumero: 2,
        situacao: 'ativo',
      }),
    ])
    expect(await cob.cedente(conta, 'ced-1')).toMatchObject({ id: 'ced-1', conta })
    expect(await cob.cedente(conta, 'ced-2')).toBeNull()
    expect(await cob.cedente(outraConta, 'ced-2')).toMatchObject({ situacao: 'inativo' })
  })

  it('pagadores: a versão vigente é a maior; os dados antigos não aparecem', async () => {
    const { cob, conta, outraConta } = await abrir()
    expect(await cob.pagadores(conta)).toEqual([
      {
        id: 'pag-1',
        conta,
        versao: 2,
        nome: 'Padaria Nova Ltda',
        documento: '11222333000181',
        email: 'contato@exemplo.test',
        telefone: '11999990000',
        cep: '01001000',
        endereco: 'Rua Fictícia, 10',
        grupo: 'Clientes',
        criadoEm: '2026-12-20T10:00:00.000Z',
      },
    ])
    expect(await cob.pagador(conta, 'pag-1')).toMatchObject({ versao: 2 })
    expect(await cob.pagador(outraConta, 'pag-1')).toBeNull()
    expect(await cob.pagadores(outraConta)).toEqual([])
    expect((await cob.grupos(conta)).map((item) => item.nome)).toEqual(['Clientes'])
    expect(await cob.grupos(outraConta)).toEqual([])
  })

  it('boletos: do mais novo ao mais antigo, cada um com a versão de registro vigente', async () => {
    const { cob, conta, outraConta } = await abrir()
    const lista = await cob.boletos(conta)
    expect(ids(lista)).toEqual(['bol-2', 'bol-1'])
    const [novo, antigo] = lista
    expect(novo).toMatchObject({ situacao: 'em_registro', versaoRegistro: 1 })
    expect(novo!.registro).toMatchObject({
      versao: 1,
      vencimento: '2027-01-10',
      valorCentavos: 15_000,
    })
    expect(antigo).toMatchObject({
      situacao: 'aberto',
      valorOriginalCentavos: 15_000,
      jurosPbMes: 100,
      multaPb: 200,
      dataEmissao: '2026-12-20',
      pagadorFoto: { nome: 'Padaria Nova Ltda' },
    })
    // Prorrogado: vale a versão 2 (vencimento e valor novos); a original continua só no banco.
    expect(antigo!.registro).toMatchObject({
      versao: 2,
      vencimento: '2027-01-20',
      valorCentavos: 14_000,
      motivo: 'prorrogacao',
      nossoNumero: '0000000001',
    })
    expect(await cob.boleto(conta, 'bol-1')).toEqual(antigo)
    expect(await cob.boleto(outraConta, 'bol-1')).toBeNull()
    expect(await cob.boleto(conta, 'nao-existe')).toBeNull()
    expect(await cob.boletos(outraConta)).toEqual([])
  })
}

describe('relógio da porta da cobrança (agora)', () => {
  const sem = async () => {
    throw new Error('fora do escopo')
  }

  it('a) em arquivo, devolve o relógio injetado (data fixa)', () => {
    const porta = cobrancaEmArquivo({
      parceiro: PARCEIRO,
      agora: () => agora,
      leitura: sem,
      escrever: sem,
    })
    expect(porta.agora().toISOString()).toBe(agora.toISOString())
  })

  it('a) em Postgres, devolve o relógio injetado (data fixa)', () => {
    const porta = cobrancaEmPostgres({
      parceiro: PARCEIRO,
      agora: () => agora,
      leitura: sem,
      escrever: sem,
    })
    expect(porta.agora().toISOString()).toBe(agora.toISOString())
  })

  it('a) pelo repositório em arquivo, devolve o relógio fixado do repositório', async () => {
    const { repo } = await repositorioComMassa()
    const porta = repo.doParceiro(PARCEIRO).cobranca()
    expect(porta.agora().toISOString()).toBe(agora.toISOString())
  })

  it('b) sem relógio injetado, devolve o relógio real', () => {
    for (const porta of [
      cobrancaEmArquivo({ parceiro: PARCEIRO, leitura: sem, escrever: sem }),
      cobrancaEmPostgres({ parceiro: PARCEIRO, leitura: sem, escrever: sem }),
    ]) {
      const antes = Date.now()
      const lido = porta.agora().getTime()
      expect(lido).toBeGreaterThanOrEqual(antes)
      expect(lido).toBeLessThanOrEqual(Date.now())
    }
  })
})

describe('porta da cobrança em arquivo', () => {
  async function abrir() {
    const { repo } = await repositorioComMassa()
    return {
      cob: repo.doParceiro(PARCEIRO).cobranca(),
      conta: CONTA,
      outraConta: OUTRA_CONTA,
      master: MASTER,
      outroMaster: OUTRO_MASTER,
    }
  }
  suiteLeituras(abrir)

  it('outro parceiro nunca vê a cobrança deste (R-17)', async () => {
    const { repo } = await repositorioComMassa()
    const cometa = repo.doParceiro('cometa-teste').cobranca()
    expect(await cometa.cedentes(CONTA)).toEqual([])
    expect(await cometa.boletos(CONTA)).toEqual([])
    expect(await cometa.pagadores(CONTA)).toEqual([])
    expect(await cometa.cedente(CONTA, 'ced-1')).toBeNull()
  })

  it('feriados nacionais em ordem de data', async () => {
    const { cob } = await abrir()
    expect(await cob.feriados()).toEqual([
      { data: '2026-12-25', nome: 'Natal' },
      { data: '2027-01-01', nome: 'Confraternização Universal' },
    ])
  })

  it('escrita atômica para as frentes: grava, repete pela chave e deixa trilha', async () => {
    const { pasta, repo } = await repositorioComMassa()
    const cob = repo.doParceiro(PARCEIRO).cobranca()
    expect(cob.armazenamento).toBe('arquivo')
    expect(cob.escritaEmPostgres).toBeUndefined()
    const contexto: Contexto = {
      ator: MASTER,
      requisicao: 'req-grupo',
      rota: 'cobranca.grupos.criar',
      chave: 'chave-grupo-1',
    }
    const criar = (nome: string) =>
      cob.escritaEmArquivo!.escrever(contexto, { nome }, 201, (estado, instante) => {
        estado.cobranca.grupos.push({
          conta: CONTA,
          nome,
          parceiro: PARCEIRO,
          criadoPor: contexto.ator,
          criadoEm: instante.toISOString(),
        })
        return { corpo: nome, acao: 'cobranca.grupo.criar', depois: { nome } }
      })
    expect(await criar('Novos')).toEqual({ status: 201, corpo: 'Novos', repetida: false })
    expect(await criar('Novos')).toEqual({ status: 201, corpo: 'Novos', repetida: true })
    expect((await cob.grupos(CONTA)).map((item) => item.nome)).toEqual(['Clientes', 'Novos'])
    // Mesma chave com outro pedido não se mistura.
    await expect(criar('Outro')).rejects.toMatchObject({ erro: 'chave_em_uso' })
    const gravado = estadoSchema.parse(JSON.parse(await arquivoDe(pasta)))
    expect(gravado.cobranca.grupos).toHaveLength(2)
    expect(
      (await repo.trilha()).filter((item) => item.acao === 'cobranca.grupo.criar'),
    ).toHaveLength(1)
  })
})

// ---------------------------------------------------------------------------------------------
const url = process.env.CORE_TESTE_DATABASE_URL
const preparo: Contexto = {
  ator: 'sistema:teste',
  requisicao: 'preparo-cobranca',
  rota: 'admin.semente.restaurar',
}

describe.skipIf(!url)('[PG] base da cobrança (migração 0010 e porta em Postgres)', () => {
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

  const PASTA_ANTIGA = ['0001_fundacao', '0002_jornada_empresa', '0003_papel_qa_leitura']
  const TABELAS_DA_COBRANCA = [
    'cedente',
    'nosso_numero',
    'pagador',
    'pagador_versao',
    'grupo_pagadores',
    'serie_boletos',
    'boleto',
    'boleto_registro',
    'boleto_evento',
    'registro_envio',
    'feriado',
  ]

  it('a) a migração aplica do zero e em cima das migrações anteriores, e a segunda vez não faz nada', async () => {
    await dono.query('DROP SCHEMA IF EXISTS core CASCADE')
    const todas = await lerMigracoes()
    expect(todas.map((item) => item.nome)).toContain('0010_cobranca_base')
    const zero = await aplicarMigracoes(dono)
    expect(zero.at(-1)).toBe('0010_cobranca_base')
    expect(await aplicarMigracoes(dono)).toEqual([])

    // Em cima das anteriores: primeiro só 0001 a 0004 (a partir do zero), depois o resto.
    await dono.query('DROP SCHEMA IF EXISTS core CASCADE')
    const pasta = await mkdtemp(join(tmpdir(), 'core-migracoes-0010-'))
    pastas.push(pasta)
    for (const migracao of todas.filter((item) => item.nome < '0005'))
      await writeFile(join(pasta, migracao.nome + '.sql'), migracao.sql)
    expect((await aplicarMigracoes(dono, pasta)).slice(0, 3)).toEqual(PASTA_ANTIGA)
    const depois = await aplicarMigracoes(dono)
    expect(depois).toContain('0010_cobranca_base')
    expect(depois).not.toContain('0001_fundacao')
    await dono.query('GRANT core_app TO CURRENT_USER').catch(() => undefined)
  })

  it('cria as 11 tabelas com RLS, política core_app_tudo e leitura do QA', async () => {
    const achou = await dono.query<{ tablename: string; rowsecurity: boolean }>(
      `SELECT tablename, rowsecurity FROM pg_tables
       WHERE schemaname = 'core' AND tablename = ANY($1::text[]) ORDER BY tablename`,
      [TABELAS_DA_COBRANCA],
    )
    expect(achou.rows.map((linha) => linha.tablename)).toEqual(TABELAS_DA_COBRANCA.toSorted())
    expect(achou.rows.every((linha) => linha.rowsecurity)).toBe(true)
    const politicas = await dono.query<{ tablename: string; policyname: string }>(
      `SELECT tablename, policyname FROM pg_policies
       WHERE schemaname = 'core' AND tablename = ANY($1::text[])`,
      [TABELAS_DA_COBRANCA],
    )
    for (const tabela of TABELAS_DA_COBRANCA) {
      const nomes = politicas.rows
        .filter((linha) => linha.tablename === tabela)
        .map((l) => l.policyname)
      expect(nomes.toSorted(), tabela).toEqual(['core_app_tudo', 'qa_leitura'])
    }
  })

  it('carrega só feriados nacionais, 2026 e 2027', async () => {
    const achou = await dono.query<{ data: string; abrangencia: string }>(
      `SELECT to_char(data, 'YYYY-MM-DD') AS data, abrangencia FROM core.feriado ORDER BY data`,
    )
    expect(achou.rows.length).toBeGreaterThanOrEqual(18)
    expect(achou.rows.every((linha) => linha.abrangencia === 'nacional')).toBe(true)
    expect(achou.rows.map((linha) => linha.data)).toEqual(
      expect.arrayContaining(['2026-12-25', '2027-01-01', '2027-03-26']),
    )
  })

  it('privilégios 3.16: o core_app não apaga, só atualiza as colunas de estado e só lê o feriado', async () => {
    const recusado = async (sql: string) =>
      expect(
        await app.query(sql).then(
          () => null,
          (erro: { code?: string }) => erro.code,
        ),
        sql,
      ).toBe('42501')
    for (const tabela of TABELAS_DA_COBRANCA) await recusado('DELETE FROM core.' + tabela)
    await recusado("UPDATE core.boleto SET descricao = 'x'")
    await recusado('UPDATE core.boleto SET valor_original_centavos = 100')
    await recusado("UPDATE core.cedente SET nome = 'x'")
    await recusado("UPDATE core.pagador_versao SET nome = 'x'")
    await recusado("UPDATE core.boleto_evento SET descricao = 'x'")
    await recusado("UPDATE core.registro_envio SET pedido = 'baixar'")
    await recusado(
      "INSERT INTO core.feriado (data, nome, abrangencia) VALUES ('2030-01-01', 'x', 'nacional')",
    )
    await recusado("UPDATE core.feriado SET nome = 'x'")
    // As colunas de estado são permitidas (nenhuma linha casa, mas o privilégio existe).
    await app.query("UPDATE core.boleto SET situacao = 'aberto', atualizado_em = now() WHERE false")
    await app.query(
      'UPDATE core.cedente SET ultimo_nosso_numero = 1, situacao = situacao WHERE false',
    )
    await app.query(
      'UPDATE core.registro_envio SET tentativas = 1, situacao = situacao WHERE false',
    )
  })

  const fabrica = async () => {
    const repo = repositorioPostgres(app, { agora: () => agora, administracao: dono })
    await repo.restaurar(preparo)
    return repo
  }

  describe('porta', () => {
    async function abrir() {
      const repo = await fabrica()
      const c = await dono.connect()
      try {
        await c.query('BEGIN')
        await gravarCobranca(c, massa('demo', 'atlas', 'nova-rota'))
        const vinculo = (id: string, conta: string, pessoa: string) =>
          c.query(
            `INSERT INTO core.vinculo_master (id, parceiro_id, conta_id, pessoa, nome, perfil, poderes,
               vinculado_por, vinculado_em)
             VALUES ($1, 'demo', $2, $3, 'Master Fictício', 'master', ARRAY['cobranca'], 'operador:ana', now())`,
            [id, conta, pessoa],
          )
        await vinculo('pg-master-1', 'atlas', 'vinculo:pg-master-1')
        await vinculo('pg-master-2', 'nova-rota', 'vinculo:pg-master-2')
        await c.query('COMMIT')
      } catch (erro) {
        await c.query('ROLLBACK')
        throw erro
      } finally {
        c.release()
      }
      return {
        repo,
        cob: repo.doParceiro('demo').cobranca(),
        conta: 'atlas',
        outraConta: 'nova-rota',
        master: 'vinculo:pg-master-1',
        outroMaster: 'vinculo:pg-master-2',
      }
    }
    suiteLeituras(abrir)

    it('feriados vêm da migração, em ordem de data', async () => {
      const { cob } = await abrir()
      const feriados = await cob.feriados()
      expect(feriados.map((item) => item.data)).toEqual(
        feriados.map((item) => item.data).toSorted(),
      )
      expect(feriados).toContainEqual({ data: '2026-12-25', nome: 'Natal' })
    })

    it('escrita atômica para as frentes: grava, repete pela chave e deixa trilha', async () => {
      const { repo, cob } = await abrir()
      expect(cob.armazenamento).toBe('postgres')
      expect(cob.escritaEmArquivo).toBeUndefined()
      const contexto: Contexto = {
        ator: 'vinculo:pg-master-1',
        requisicao: 'req-grupo-pg',
        rota: 'cobranca.grupos.criar',
        chave: 'chave-grupo-pg-1',
      }
      const criar = (nome: string) =>
        cob.escritaEmPostgres!.escrever(contexto, { nome }, 201, async (c, instante) => {
          await c.query(
            `INSERT INTO core.grupo_pagadores (conta_id, nome, parceiro_id, criado_por, criado_em)
             VALUES ('atlas', $1, 'demo', $2, $3::timestamptz)`,
            [nome, contexto.ator, instante.toISOString()],
          )
          return { corpo: nome, acao: 'cobranca.grupo.criar', depois: { nome } }
        })
      expect(await criar('Novos')).toEqual({ status: 201, corpo: 'Novos', repetida: false })
      expect(await criar('Novos')).toEqual({ status: 201, corpo: 'Novos', repetida: true })
      expect((await cob.grupos('atlas')).map((item) => item.nome)).toEqual(['Clientes', 'Novos'])
      await expect(criar('Outro')).rejects.toMatchObject({ erro: 'chave_em_uso' })
      expect(
        (await repo.trilha()).filter((item) => item.acao === 'cobranca.grupo.criar'),
      ).toHaveLength(1)
    })

    it('a restauração da semente limpa a cobrança e mantém os feriados', async () => {
      const { repo, cob } = await abrir()
      expect(await cob.boletos('atlas')).toHaveLength(2)
      await repo.restaurar(preparo)
      const depois = repo.doParceiro('demo').cobranca()
      expect(await depois.boletos('atlas')).toEqual([])
      expect(await depois.cedentes('atlas')).toEqual([])
      expect(await depois.pagadores('atlas')).toEqual([])
      expect((await depois.feriados()).length).toBeGreaterThanOrEqual(18)
      const contagens = await dono.query<{ n: string }>(
        'SELECT (SELECT count(*) FROM core.cedente) + (SELECT count(*) FROM core.boleto_evento) AS n',
      )
      expect(contagens.rows[0]!.n).toBe('0')
    })
  })
})
