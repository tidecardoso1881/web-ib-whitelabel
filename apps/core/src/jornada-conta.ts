import { afterEach, expect, test } from 'vitest'
import { contaCoreSchema, lancamentoCoreSchema } from '@ib/contratos/core-contas'
import {
  aberturaAceitaSchema,
  empresaSchema,
  PODERES_MASTER,
  pedidoContaSchema,
  type PedidoConta,
} from './empresa.ts'
import {
  abrirServidor,
  PARCEIRO_AURORA,
  PARCEIRO_COMETA,
  type Api,
  type Pedido,
} from './jornada-transferencia.ts'
import type { RepositorioCore } from './repositorio.ts'

// Jornada PJ · abrir uma única conta e vincular o Master pelas APIs do Core (P136, fluxo B, decisão do
// Tide em 20/12). Ao salvar nasce só o pedido de abertura, com ID durável; a conta nasce na aprovação,
// em abertura, e só movimenta depois de validação da empresa, poderes do Master e liberação.
// A mesma lista de casos roda contra o arquivo e contra o Postgres descartável de
// `CORE_TESTE_DATABASE_URL`. Todo pedido passa pelo servidor HTTP do Core. Dados e dinheiro fictícios.

const OPERADOR_HABILITA = 'operador:qa-habilita'
const OPERADOR_VALIDA = 'operador:qa-valida'
const OPERADOR_PEDE = 'operador:qa-pede'
const OPERADOR_APROVA = 'operador:qa-aprova'
const OPERADOR_LIBERA = 'operador:qa-libera'
const OPERADOR_VINCULA = 'operador:qa-vincula'
const MASTER = 'vinculo:master-padaria'
const OUTRO_MASTER = 'vinculo:outra-pessoa'
const CONTA_ATIVA = 'aurora-conta-1' // conta da massa da jornada: ativa, não nasceu de pedido
const CNPJ_1 = '11222333000181'
const CNPJ_2 = '33444555000106'

export interface ArmazenadoConta {
  /** Contas de cliente e internas. */
  contas: number
  lancamentos: number
  operacoes: number
  pedidos: number
  vinculos: number
  idempotencia: number
}

export interface AmbienteJornadaConta {
  /** Repositório novo, com a massa da jornada (parceiros e contas) já gravada. */
  iniciar(): Promise<RepositorioCore>
  /** Outro repositório sobre o MESMO armazenamento: é o reinício do processo do Core. */
  reabrir(): RepositorioCore
  /** Contagens lidas direto do armazenamento, para provar o que NÃO foi criado. */
  armazenado(): Promise<ArmazenadoConta>
}

const retaguarda = (pedido: Omit<Pedido, 'papel'>): Pedido => ({ ...pedido, papel: 'retaguarda' })

export function suiteJornadaConta(ambiente: AmbienteJornadaConta) {
  const abertos: Api[] = []
  afterEach(async () => {
    for (const api of abertos.splice(0)) await api.fechar().catch(() => undefined)
  })
  async function montar() {
    const repo = await ambiente.iniciar()
    const api = await abrirServidor(repo)
    abertos.push(api)
    return { repo, api }
  }

  let contador = 0
  const chave = (prefixo: string) => prefixo + '-' + ++contador

  const habilitar = () =>
    retaguarda({
      rota: '/admin/parceiros/' + PARCEIRO_AURORA + '/habilitacao',
      ator: OPERADOR_HABILITA,
      chave: chave('hab'),
      corpo: { motivo: 'Parceiro de teste habilitado' },
    })
  const cadastrar = (cnpj: string, razaoSocial: string) =>
    retaguarda({
      rota: '/admin/empresas',
      chave: chave('cad'),
      corpo: { cnpj, razaoSocial, responsavel: 'Maria Fictícia', endereco: 'Rua Fictícia, 1' },
    })
  const verificar = (empresa: string, resultado: 'validada' | 'recusada' = 'validada') =>
    retaguarda({
      rota: '/admin/empresas/' + empresa + '/verificacao',
      ator: OPERADOR_VALIDA,
      chave: chave('ver'),
      corpo: { resultado, motivo: 'Validação fictícia QA' },
    })
  const pedirAbertura = (empresa: string, k = chave('abr')) =>
    retaguarda({
      rota: '/admin/empresas/' + empresa + '/abertura-conta',
      ator: OPERADOR_PEDE,
      chave: k,
      corpo: {},
    })
  const aprovar = (pedido: string, k = chave('apr'), parceiro = PARCEIRO_AURORA) =>
    retaguarda({
      rota: '/admin/pedidos-abertura/' + pedido + '/aprovacao',
      parceiro,
      ator: OPERADOR_APROVA,
      chave: k,
      corpo: { motivo: 'Documentos conferidos' },
    })
  const vincular = (conta: string, pessoa = MASTER, k = chave('mst'), parceiro = PARCEIRO_AURORA) =>
    retaguarda({
      rota: '/admin/contas/' + conta + '/master',
      parceiro,
      ator: OPERADOR_VINCULA,
      chave: k,
      corpo: { pessoa, nome: 'Maria Fictícia' },
    })
  const liberar = (conta: string, k = chave('lib')) =>
    retaguarda({
      rota: '/admin/contas/' + conta + '/liberacao',
      ator: OPERADOR_LIBERA,
      chave: k,
      corpo: { motivo: 'Poderes do Master conferidos' },
    })
  const lerPedido = (pedido: string, parceiro = PARCEIRO_AURORA) =>
    retaguarda({ rota: '/admin/pedidos-abertura/' + pedido, parceiro })

  /** Parceiro habilitado, empresa cadastrada e validada e pedido de abertura salvo. */
  async function pedidoSalvo(api: Api, cnpj = CNPJ_1, habilitado = false) {
    if (!habilitado) expect((await api.chamar(habilitar())).status).toBe(201)
    const cadastro = await api.chamar(cadastrar(cnpj, 'Padaria Fictícia ' + cnpj + ' Ltda'))
    expect(cadastro.status).toBe(201)
    const empresa = empresaSchema.parse(cadastro.corpo)
    expect((await api.chamar(verificar(empresa.id))).status).toBe(201)
    const aceita = await api.chamar(pedirAbertura(empresa.id))
    expect(aceita.status).toBe(201)
    return { empresa, pedido: aberturaAceitaSchema.parse(aceita.corpo).pedido }
  }
  const visao = (corpo: unknown): PedidoConta => pedidoContaSchema.parse(corpo)
  /** Aprova o pedido e devolve a visão (a conta nasce em abertura). */
  async function aprovada(api: Api, pedido: string) {
    const resposta = await api.chamar(aprovar(pedido))
    expect(resposta.status).toBe(201)
    return visao(resposta.corpo)
  }
  async function contaComMaster(api: Api, cnpj = CNPJ_1, habilitado = false) {
    const { empresa, pedido } = await pedidoSalvo(api, cnpj, habilitado)
    const conta = (await aprovada(api, pedido)).conta!
    expect((await api.chamar(vincular(conta.id))).status).toBe(201)
    return { empresa, pedido, conta }
  }

  const trilhaDe = async (repo: RepositorioCore) =>
    (await repo.trilha()).filter((linha) => linha.parceiro === PARCEIRO_AURORA)
  const acoes = (linhas: { acao: string }[]) => linhas.map((linha) => linha.acao)

  /** Saldo e extrato como o cliente os vê pelas rotas de leitura. */
  async function foto(api: Api, contas: string[]) {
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
  const creditar = (conta: string, valorCentavos: number, k = chave('aj')) =>
    retaguarda({
      rota: '/admin/ajustes',
      chave: k,
      corpo: { conta, tipo: 'credito', valorCentavos, motivo: 'Crédito fictício QA' },
    })
  const transferir = (
    origem: string,
    destino: string,
    valorCentavos: number,
    k = chave('tef'),
  ) => ({
    rota: '/transferencias',
    chave: k,
    corpo: { origem, destino, valorCentavos, descricao: 'Transferência QA' },
  })

  test('a · aprovar o pedido cria uma única conta em abertura, com saldo zero e sem lançamento', async () => {
    const { repo, api } = await montar()
    const { empresa, pedido } = await pedidoSalvo(api)
    const antes = await ambiente.armazenado()

    // Salvar deixou só o pedido, com ID durável: ainda não há conta.
    const salvo = await api.chamar(lerPedido(pedido))
    expect(salvo.status).toBe(200)
    expect(visao(salvo.corpo)).toMatchObject({
      pedido,
      empresa: empresa.id,
      situacao: 'solicitado',
      solicitadoPor: OPERADOR_PEDE,
      conta: null,
      master: null,
    })
    expect(antes.pedidos).toBe(1)

    const aprovada1 = await api.chamar(aprovar(pedido))
    expect(aprovada1).toMatchObject({ status: 201, repetida: false })
    const corpo = visao(aprovada1.corpo)
    expect(corpo).toMatchObject({
      pedido,
      situacao: 'aprovado',
      aprovadoPor: OPERADOR_APROVA,
      conta: { agencia: '0001', situacao: 'em_abertura', titular: empresa.razaoSocial },
      master: null,
    })
    expect(corpo.conta!.numero).toMatch(/^\d{6,}-\d$/)

    // Nasceu uma conta (e só ela): saldo zero, extrato vazio, nenhuma operação nem lançamento.
    const depois = await ambiente.armazenado()
    expect(depois).toEqual({
      ...antes,
      contas: antes.contas + 1,
      idempotencia: antes.idempotencia + 1,
    })
    expect(await foto(api, [corpo.conta!.id])).toEqual({
      [corpo.conta!.id]: { saldo: 0, extrato: [] },
    })
    const trilha = await trilhaDe(repo)
    const abertura = trilha.filter((linha) => linha.acao === 'conta.abrir')
    expect(abertura).toHaveLength(1)
    expect(abertura[0]).toMatchObject({
      ator: OPERADOR_APROVA,
      depois: { pedido, empresa: empresa.id, conta: corpo.conta!.id, situacao: 'em_abertura' },
    })
  })

  test('a · cada empresa tem a sua conta, com número próprio, e a leitura do pedido a acha', async () => {
    const { api } = await montar()
    const primeira = await pedidoSalvo(api, CNPJ_1)
    const segunda = await pedidoSalvo(api, CNPJ_2, true)
    const contaA = (await aprovada(api, primeira.pedido)).conta!
    const contaB = (await aprovada(api, segunda.pedido)).conta!
    expect(contaA.id).not.toBe(contaB.id)
    expect(contaA.numero).not.toBe(contaB.numero)
    const lida = visao((await api.chamar(lerPedido(segunda.pedido))).corpo)
    expect(lida.conta).toEqual(contaB)
    expect(lida.empresa).toBe(segunda.empresa.id)
  })

  test('a · empresa que deixa de estar validada não tem o pedido aprovado, e nada é criado', async () => {
    const { repo, api } = await montar()
    const { empresa, pedido } = await pedidoSalvo(api)
    expect((await api.chamar(verificar(empresa.id, 'recusada'))).status).toBe(201)
    const antes = await ambiente.armazenado()

    const recusada = await api.chamar(aprovar(pedido))
    expect(recusada).toMatchObject({
      status: 422,
      corpo: { erro: 'ativacao_pendente', detalhes: [{ campo: 'empresa' }] },
    })
    // Só a recusa guardada na chave (6.2); nada de negócio é gravado.
    expect(await ambiente.armazenado()).toEqual({ ...antes, idempotencia: antes.idempotencia + 1 })
    expect(visao((await api.chamar(lerPedido(pedido))).corpo)).toMatchObject({
      situacao: 'solicitado',
      conta: null,
    })
    const recusas = (await trilhaDe(repo)).filter((linha) => linha.acao === 'operacao.recusar')
    expect(recusas).toHaveLength(1)
    expect(recusas[0]).toMatchObject({
      ator: OPERADOR_APROVA,
      depois: { erro: 'ativacao_pendente' },
    })

    // Validada de novo, o mesmo pedido segue e nasce a conta.
    expect((await api.chamar(verificar(empresa.id))).status).toBe(201)
    expect((await aprovada(api, pedido)).conta).toMatchObject({ situacao: 'em_abertura' })
  })

  test('a · o Master é vinculado à conta certa, com os poderes de Master definidos pelo Core', async () => {
    const { repo, api } = await montar()
    const primeira = await pedidoSalvo(api, CNPJ_1)
    const segunda = await pedidoSalvo(api, CNPJ_2, true)
    const contaA = (await aprovada(api, primeira.pedido)).conta!
    const contaB = (await aprovada(api, segunda.pedido)).conta!
    const antes = await ambiente.armazenado()

    const vinculada = await api.chamar(vincular(contaA.id))
    expect(vinculada).toMatchObject({ status: 201, repetida: false })
    const corpo = visao(vinculada.corpo)
    expect(corpo).toMatchObject({
      pedido: primeira.pedido,
      conta: { id: contaA.id, situacao: 'em_abertura' },
      master: {
        pessoa: MASTER,
        perfil: 'master',
        poderes: [...PODERES_MASTER],
        vinculadoPor: OPERADOR_VINCULA,
      },
    })
    expect((await ambiente.armazenado()).vinculos).toBe(antes.vinculos + 1)
    // A outra conta continua sem Master.
    expect(visao((await api.chamar(lerPedido(segunda.pedido))).corpo)).toMatchObject({
      conta: { id: contaB.id },
      master: null,
    })
    // Quem chama não escolhe os poderes: campo extra é 400 e nada muda.
    const comPoderes = await api.chamar({
      ...vincular(contaB.id, OUTRO_MASTER),
      corpo: { pessoa: OUTRO_MASTER, nome: 'Fulano', poderes: ['consultar'] },
    })
    expect(comPoderes).toMatchObject({ status: 400, corpo: { erro: 'entrada_invalida' } })
    const semFormato = await api.chamar(vincular(contaB.id, 'qualquer-coisa'))
    expect(semFormato).toMatchObject({ status: 400, corpo: { erro: 'entrada_invalida' } })
    expect((await ambiente.armazenado()).vinculos).toBe(antes.vinculos + 1)

    const vinculo = (await trilhaDe(repo)).filter((linha) => linha.acao === 'conta.master.vincular')
    expect(vinculo).toHaveLength(1)
    expect(vinculo[0]).toMatchObject({
      ator: OPERADOR_VINCULA,
      depois: { conta: contaA.id, pessoa: MASTER, poderes: [...PODERES_MASTER] },
    })
  })

  test('a · só conta que nasceu de pedido recebe Master; conta inexistente ou de outro parceiro não existe', async () => {
    const { api } = await montar()
    const { conta } = await contaComMaster(api)
    const antes = await ambiente.armazenado()

    // Conta da massa da jornada (ativa, sem pedido): não é conta aberta por esta jornada.
    expect(await api.chamar(vincular(CONTA_ATIVA))).toMatchObject({
      status: 403,
      corpo: { erro: 'sem_permissao' },
    })
    expect(await api.chamar(vincular('conta-que-nao-existe'))).toMatchObject({
      status: 404,
      corpo: { erro: 'conta_inexistente' },
    })
    // O Master de outro parceiro não alcança a conta da Aurora (o Cometa nem foi habilitado).
    const deFora = await api.chamar(vincular(conta.id, MASTER, chave('mst'), PARCEIRO_COMETA))
    expect(deFora.status).toBe(404)
    expect(JSON.stringify(deFora.corpo)).not.toContain(conta.id)
    // Troca de Master não é por aqui (RN-29): outra pessoa na mesma conta é conflito.
    expect(await api.chamar(vincular(conta.id, OUTRO_MASTER))).toMatchObject({
      status: 409,
      corpo: { erro: 'conflito_versao' },
    })
    const depois = await ambiente.armazenado()
    expect(depois.vinculos).toBe(antes.vinculos)
    expect(depois.contas).toBe(antes.contas)
  })

  test('b · conta ainda não liberada não movimenta: o Core recusa e saldo e razão não mudam', async () => {
    const { repo, api } = await montar()
    const { conta } = await contaComMaster(api)
    expect((await api.chamar(creditar(CONTA_ATIVA, 100_000))).status).toBe(201)
    const antes = await foto(api, [CONTA_ATIVA, conta.id])
    const armazenadoAntes = await ambiente.armazenado()
    const trilhaAntes = (await trilhaDe(repo)).length

    const recusadas = [
      transferir(conta.id, CONTA_ATIVA, 100, 'b-saindo'), // saindo da conta em abertura
      transferir(CONTA_ATIVA, conta.id, 100, 'b-entrando'), // entrando nela
      { ...creditar(conta.id, 100_000, 'b-ajuste'), papel: 'retaguarda' as const }, // ajuste da retaguarda
    ]
    for (const pedido of recusadas) {
      const resposta = await api.chamar(pedido)
      expect(resposta.status).toBe(422)
      expect(resposta.corpo).toMatchObject({ erro: 'conta_indisponivel' })
    }
    expect(await foto(api, [CONTA_ATIVA, conta.id])).toEqual(antes)
    expect(antes[conta.id]).toEqual({ saldo: 0, extrato: [] })
    const armazenadoDepois = await ambiente.armazenado()
    // Só as três chaves de recusa foram guardadas: nenhuma operação nem lançamento nasceu.
    expect(armazenadoDepois).toEqual({
      ...armazenadoAntes,
      idempotencia: armazenadoAntes.idempotencia + 3,
    })
    const novas = (await trilhaDe(repo)).slice(trilhaAntes)
    expect(acoes(novas)).toEqual(Array(3).fill('operacao.recusar'))
    // Repetir a chave devolve a mesma recusa, nunca um sucesso.
    expect(await api.chamar(recusadas[0]!)).toMatchObject({ status: 422, repetida: true })
    expect(await foto(api, [CONTA_ATIVA, conta.id])).toEqual(antes)
  })

  test('b · sem Master com poderes, ou com a empresa sem validação, a liberação é recusada', async () => {
    const { repo, api } = await montar()
    const { empresa, pedido } = await pedidoSalvo(api)
    const conta = (await aprovada(api, pedido)).conta!
    const antes = await ambiente.armazenado()

    // Sem Master vinculado.
    const semMaster = await api.chamar(liberar(conta.id))
    expect(semMaster).toMatchObject({
      status: 422,
      corpo: { erro: 'ativacao_pendente', detalhes: [{ campo: 'master' }] },
    })
    expect((semMaster.corpo as { detalhes: unknown[] }).detalhes).toHaveLength(1)
    expect((await api.chamar(vincular(conta.id))).status).toBe(201)
    // Empresa deixou de estar validada.
    expect((await api.chamar(verificar(empresa.id, 'recusada'))).status).toBe(201)
    expect(await api.chamar(liberar(conta.id))).toMatchObject({
      status: 422,
      corpo: { erro: 'ativacao_pendente', detalhes: [{ campo: 'empresa' }] },
    })
    // Conta da massa (não nasceu de pedido) e conta que não existe.
    expect((await api.chamar(liberar(CONTA_ATIVA))).status).toBe(403)
    expect((await api.chamar(liberar('conta-que-nao-existe'))).status).toBe(404)

    expect(visao((await api.chamar(lerPedido(pedido))).corpo)).toMatchObject({
      situacao: 'aprovado',
      conta: { situacao: 'em_abertura' },
      liberadoPor: null,
    })
    // E a conta segue sem movimentar.
    const tentativa = await api.chamar(transferir(conta.id, CONTA_ATIVA, 1, 'b-sem-liberar'))
    expect(tentativa).toMatchObject({ status: 422, corpo: { erro: 'conta_indisponivel' } })
    const depois = await ambiente.armazenado()
    expect(depois.lancamentos).toBe(antes.lancamentos)
    expect(depois.operacoes).toBe(antes.operacoes)
    const trilha = await trilhaDe(repo)
    expect(acoes(trilha)).not.toContain('conta.liberar')
    // 422 com chave: a recusa é guardada como operacao.recusar; 403 e 404 seguem em conta.liberar.recusar.
    expect(trilha.filter((linha) => linha.acao === 'operacao.recusar')).toHaveLength(3)
    expect(trilha.filter((linha) => linha.acao === 'conta.liberar.recusar')).toHaveLength(2)
  })

  test('b · recusa por ativação pendente: a mesma chave repete a mesma recusa; corrigida a pendência, só chave nova passa', async () => {
    const { api } = await montar()
    const { empresa, pedido } = await pedidoSalvo(api)
    const campos = (corpo: unknown) =>
      (corpo as { detalhes: { campo: string }[] }).detalhes.map((d) => d.campo).sort()
    // O id da requisição muda a cada chamada; o resto da recusa guardada é o mesmo.
    const semRequisicao = (corpo: unknown) => {
      const { requisicao: _ignorada, ...resto } = corpo as Record<string, unknown>
      return resto
    }
    const mesmaRecusa = (repetida: { corpo: unknown }, original: { corpo: unknown }) =>
      expect(semRequisicao(repetida.corpo)).toEqual(semRequisicao(original.corpo))

    // Aprovação com a empresa recusada: repetir a chave devolve a mesma recusa, sem gravar nada novo.
    expect((await api.chamar(verificar(empresa.id, 'recusada'))).status).toBe(201)
    const aprovacao = await api.chamar(aprovar(pedido, 'h-apr'))
    expect(aprovacao.status).toBe(422)
    expect(campos(aprovacao.corpo)).toEqual(['empresa'])
    const armazenadoAprovacao = await ambiente.armazenado()
    const repetidaApr = await api.chamar(aprovar(pedido, 'h-apr'))
    expect(repetidaApr).toMatchObject({ status: 422, repetida: true })
    mesmaRecusa(repetidaApr, aprovacao)
    expect(await ambiente.armazenado()).toEqual(armazenadoAprovacao)
    // Empresa validada de novo: a chave antiga segue recusada; chave nova aprova.
    expect((await api.chamar(verificar(empresa.id))).status).toBe(201)
    const antigaApr = await api.chamar(aprovar(pedido, 'h-apr'))
    expect(antigaApr).toMatchObject({ status: 422, repetida: true })
    mesmaRecusa(antigaApr, aprovacao)
    const aprovada1 = await api.chamar(aprovar(pedido, 'h-apr-nova'))
    expect(aprovada1.status).toBe(201)
    const conta = visao(aprovada1.corpo).conta!

    // Liberação com empresa recusada e sem Master: detalhes com empresa e master juntos.
    expect((await api.chamar(verificar(empresa.id, 'recusada'))).status).toBe(201)
    const liberacao = await api.chamar(liberar(conta.id, 'h-lib'))
    expect(liberacao).toMatchObject({ status: 422, corpo: { erro: 'ativacao_pendente' } })
    expect(campos(liberacao.corpo)).toEqual(['empresa', 'master'])
    const armazenadoLiberacao = await ambiente.armazenado()
    const repetidaLib = await api.chamar(liberar(conta.id, 'h-lib'))
    expect(repetidaLib).toMatchObject({ status: 422, repetida: true })
    mesmaRecusa(repetidaLib, liberacao)
    expect(await ambiente.armazenado()).toEqual(armazenadoLiberacao)

    // Corrigidas as pendências: a chave antiga devolve a recusa guardada; chave nova libera.
    expect((await api.chamar(verificar(empresa.id))).status).toBe(201)
    expect((await api.chamar(vincular(conta.id))).status).toBe(201)
    const antigaLib = await api.chamar(liberar(conta.id, 'h-lib'))
    expect(antigaLib).toMatchObject({ status: 422, repetida: true })
    mesmaRecusa(antigaLib, liberacao)
    const liberada = await api.chamar(liberar(conta.id, 'h-lib-nova'))
    expect(liberada).toMatchObject({ status: 201, repetida: false })
    expect(visao(liberada.corpo)).toMatchObject({ situacao: 'liberado' })
  })

  test('b · liberada, a conta passa a movimentar: o razão fecha com débito e crédito', async () => {
    const { repo, api } = await montar()
    const { conta } = await contaComMaster(api)
    expect((await api.chamar(creditar(CONTA_ATIVA, 100_000))).status).toBe(201)

    const liberada = await api.chamar(liberar(conta.id))
    expect(liberada).toMatchObject({ status: 201, repetida: false })
    expect(visao(liberada.corpo)).toMatchObject({
      situacao: 'liberado',
      conta: { id: conta.id, situacao: 'ativa' },
      liberadoPor: OPERADOR_LIBERA,
      master: { pessoa: MASTER },
    })
    const liberacao = (await trilhaDe(repo)).filter((linha) => linha.acao === 'conta.liberar')
    expect(liberacao).toHaveLength(1)
    expect(liberacao[0]).toMatchObject({
      ator: OPERADOR_LIBERA,
      antes: { situacao: 'em_abertura' },
      depois: { conta: conta.id, situacao: 'ativa', master: MASTER },
    })

    const movimento = await api.chamar(transferir(CONTA_ATIVA, conta.id, 25_000, 'b-libera'))
    expect(movimento.status).toBe(201)
    const depois = await foto(api, [CONTA_ATIVA, conta.id])
    expect(depois[CONTA_ATIVA]!.saldo).toBe(75_000)
    expect(depois[conta.id]!.saldo).toBe(25_000)
    expect(depois[conta.id]!.extrato).toHaveLength(1)
  })

  test('c · repetir a aprovação, com a mesma chave ou outra, devolve a mesma conta e não duplica nada', async () => {
    const { repo, api } = await montar()
    const { pedido } = await pedidoSalvo(api)
    const primeira = await api.chamar(aprovar(pedido, 'c-aprovar'))
    expect(primeira.status).toBe(201)
    const conta = visao(primeira.corpo).conta!
    const armazenado = await ambiente.armazenado()
    const trilhaAntes = await trilhaDe(repo)

    // Mesma chave: a resposta guardada volta, marcada como repetida.
    const repetida = await api.chamar(aprovar(pedido, 'c-aprovar'))
    expect(repetida).toMatchObject({ status: 201, repetida: true })
    expect(repetida.corpo).toEqual(primeira.corpo)
    // Chave nova, mesmo pedido: a mesma conta, sem linha nova em lugar nenhum.
    const outra = await api.chamar(aprovar(pedido, 'c-aprovar-2'))
    expect(outra).toMatchObject({ status: 201, repetida: false })
    expect(visao(outra.corpo).conta).toEqual(conta)
    expect(await ambiente.armazenado()).toEqual({
      ...armazenado,
      idempotencia: armazenado.idempotencia + 1, // só a chave nova; nenhum fato novo
    })
    expect(await trilhaDe(repo)).toEqual(trilhaAntes)
    // Repetir o pedido de abertura (outra chave) devolve o mesmo número de pedido.
    const empresaId = visao(outra.corpo).empresa
    const reaberta = await api.chamar(pedirAbertura(empresaId))
    expect(aberturaAceitaSchema.parse(reaberta.corpo).pedido).toBe(pedido)
    expect((await ambiente.armazenado()).pedidos).toBe(armazenado.pedidos)
    // A mesma chave com outro corpo é conflito, não uma segunda conta.
    const conflito = await api.chamar({
      ...aprovar(pedido, 'c-aprovar'),
      corpo: { motivo: 'Outro motivo' },
    })
    expect(conflito).toMatchObject({ status: 409, corpo: { erro: 'chave_em_uso' } })
    expect((await ambiente.armazenado()).contas).toBe(armazenado.contas)
  })

  test('c · vincular o Master e liberar de novo devolvem o mesmo resultado, sem linha nova', async () => {
    const { repo, api } = await montar()
    const { conta } = await contaComMaster(api)
    const liberada = await api.chamar(liberar(conta.id, 'c-liberar'))
    expect(liberada.status).toBe(201)
    const armazenado = await ambiente.armazenado()
    const trilhaAntes = await trilhaDe(repo)

    expect(await api.chamar(liberar(conta.id, 'c-liberar'))).toMatchObject({
      status: 201,
      repetida: true,
      corpo: liberada.corpo,
    })
    const liberadaDeNovo = await api.chamar(liberar(conta.id, 'c-liberar-2'))
    expect(liberadaDeNovo).toMatchObject({ status: 201, repetida: false })
    expect(liberadaDeNovo.corpo).toEqual(liberada.corpo)
    const masterDeNovo = await api.chamar(vincular(conta.id, MASTER, 'c-master-2'))
    expect(masterDeNovo).toMatchObject({ status: 201, repetida: false })
    expect(masterDeNovo.corpo).toEqual(liberada.corpo)
    expect(await ambiente.armazenado()).toEqual({
      ...armazenado,
      idempotencia: armazenado.idempotencia + 2,
    })
    expect(await trilhaDe(repo)).toEqual(trilhaAntes)
  })

  test('c · pedidos de aprovação ao mesmo tempo, com chaves diferentes, geram uma só conta', async () => {
    const { repo, api } = await montar()
    const { pedido } = await pedidoSalvo(api)
    const antes = await ambiente.armazenado()
    const respostas = await Promise.all(
      Array.from({ length: 5 }, (_, i) => api.chamar(aprovar(pedido, 'c-conc-' + i))),
    )
    expect(respostas.every((resposta) => resposta.status === 201)).toBe(true)
    const contas = new Set(respostas.map((resposta) => visao(resposta.corpo).conta!.id))
    expect(contas.size).toBe(1)
    expect((await ambiente.armazenado()).contas).toBe(antes.contas + 1)
    const aberturas = (await trilhaDe(repo)).filter((linha) => linha.acao === 'conta.abrir')
    expect(aberturas).toHaveLength(1)
  })

  test('c · aprovações de empresas diferentes ao mesmo tempo ganham números diferentes', async () => {
    const { api } = await montar()
    const primeira = await pedidoSalvo(api, CNPJ_1)
    const segunda = await pedidoSalvo(api, CNPJ_2, true)
    const [a, b] = await Promise.all([
      api.chamar(aprovar(primeira.pedido)),
      api.chamar(aprovar(segunda.pedido)),
    ])
    expect([a.status, b.status]).toEqual([201, 201])
    expect(visao(a.corpo).conta!.numero).not.toBe(visao(b.corpo).conta!.numero)
  })

  test('c · depois de reiniciar o Core, a conta, o Master, a liberação e a chave continuam valendo', async () => {
    const { api } = await montar()
    const { pedido } = await pedidoSalvo(api)
    const aprovacao = await api.chamar(aprovar(pedido, 'c-reinicio'))
    const conta = visao(aprovacao.corpo).conta!
    expect((await api.chamar(vincular(conta.id))).status).toBe(201)
    const antes = await ambiente.armazenado()
    await api.fechar()
    abertos.splice(abertos.indexOf(api), 1)

    const reaberto = await abrirServidor(ambiente.reabrir())
    abertos.push(reaberto)
    // Resposta perdida: o cliente repete o pedido e recebe a mesma conta, e a leitura do pedido a mostra.
    const repetida = await reaberto.chamar(aprovar(pedido, 'c-reinicio'))
    expect(repetida).toMatchObject({ status: 201, repetida: true })
    expect(repetida.corpo).toEqual(aprovacao.corpo)
    expect(visao((await reaberto.chamar(lerPedido(pedido))).corpo)).toMatchObject({
      conta,
      master: { pessoa: MASTER },
    })
    expect(await ambiente.armazenado()).toEqual(antes)
    expect((await reaberto.chamar(liberar(conta.id))).status).toBe(201)
    expect(visao((await reaberto.chamar(lerPedido(pedido))).corpo).conta?.situacao).toBe('ativa')
  })

  test('só a retaguarda abre conta: o token do BFF é recusado e outro parceiro não vê o pedido', async () => {
    const { api } = await montar()
    const { conta, pedido } = await contaComMaster(api)
    const antes = await ambiente.armazenado()
    for (const rota of [
      aprovar(pedido),
      vincular(conta.id, OUTRO_MASTER),
      liberar(conta.id),
      lerPedido(pedido),
    ]) {
      const resposta = await api.chamar({ ...rota, papel: 'bff' })
      expect(resposta).toMatchObject({ status: 401, corpo: { erro: 'nao_autenticado' } })
    }
    // O pedido da Aurora não existe para o Cometa, e a aprovação por ele não cria nada.
    const leitura = await api.chamar(lerPedido(pedido, PARCEIRO_COMETA))
    expect(leitura).toMatchObject({ status: 404, corpo: { erro: 'nao_encontrado' } })
    const aprovacao = await api.chamar(aprovar(pedido, chave('apr'), PARCEIRO_COMETA))
    expect(aprovacao.status).toBe(404)
    expect(JSON.stringify([leitura.corpo, aprovacao.corpo])).not.toContain(pedido)
    expect(await ambiente.armazenado()).toEqual(antes)
  })
}
