import { afterEach, expect, test } from 'vitest'
import { aberturaAceitaSchema, empresaSchema, type Empresa } from './empresa.ts'
import {
  abrirServidor,
  estadoDaJornada,
  PARCEIRO_AURORA,
  PARCEIRO_COMETA,
  type Api,
  type Pedido,
} from './jornada-transferencia.ts'
import type { Estado } from './estado.ts'
import type { RepositorioCore } from './repositorio.ts'

// Jornada PJ · parceiro habilitado e empresa validada pelas APIs do Core (P135, critérios a a d).
// A mesma lista de casos roda contra o arquivo e contra o Postgres descartável de
// `CORE_TESTE_DATABASE_URL`. Todo pedido passa pelo servidor HTTP do Core, com token da retaguarda e ator.
// Nada aqui abre conta: o Core para antes de decidir o número dela. Dados fictícios.

const OPERADOR_HABILITA = 'operador:qa-habilita'
const OPERADOR_VALIDA = 'operador:qa-valida'
const OPERADOR_PEDE = 'operador:qa-pede'
const CNPJ = '11222333000181'
const PARCEIRO_INEXISTENTE = 'boreal-teste'

/** Empresa já cadastrada e validada num parceiro que NUNCA foi habilitado: só a habilitação a barra. */
export const EMPRESA_DO_COMETA: Empresa = empresaSchema.parse({
  id: 'cometa-empresa-1',
  parceiro: PARCEIRO_COMETA,
  cnpj: '22333444000195',
  razaoSocial: 'Loja Fictícia de Outro Parceiro Ltda',
  responsavel: 'Responsável Fictício',
  endereco: 'Rua Fictícia, 100',
  validacao: 'validada',
  validadoPor: 'operador:semente',
  validadoEm: '2026-12-20T14:00:00.000Z',
  validacaoMotivo: 'Massa de teste',
  criadoPor: 'operador:semente',
  criadoEm: '2026-12-20T13:00:00.000Z',
})

/** Estado do arquivo: a jornada da transferência mais a empresa do Cometa. */
export function estadoDaJornadaEmpresa(agora: Date): Estado {
  const estado = estadoDaJornada(agora)
  estado.empresas.push(EMPRESA_DO_COMETA)
  return estado
}

export interface Armazenado {
  contas: number
  lancamentos: number
  operacoes: number
  empresas: number
  habilitacoes: number
  idempotencia: number
}

export interface AmbienteJornadaEmpresa {
  /** Repositório novo, com a massa da jornada e a empresa do Cometa já gravadas. */
  iniciar(): Promise<RepositorioCore>
  /** Outro repositório sobre o MESMO armazenamento: é o reinício do processo do Core. */
  reabrir(): RepositorioCore
  /** Suspende o parceiro direto no armazenamento (não há rota para isso); vale para quem reabrir. */
  suspender(parceiro: string): Promise<void>
  /** Contagens lidas direto do armazenamento (arquivo ou tabelas), para provar o que NÃO foi criado. */
  armazenado(): Promise<Armazenado>
}

const retaguarda = (pedido: Omit<Pedido, 'papel'>): Pedido => ({ ...pedido, papel: 'retaguarda' })

export function suiteJornadaEmpresa(ambiente: AmbienteJornadaEmpresa) {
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

  const habilitar = (parceiro = PARCEIRO_AURORA, chave = 'p135-habilitar') =>
    retaguarda({
      rota: '/admin/parceiros/' + parceiro + '/habilitacao',
      parceiro,
      ator: OPERADOR_HABILITA,
      chave,
      corpo: { motivo: 'Parceiro de teste habilitado' },
    })
  const cadastrar = (
    campos: Record<string, unknown> = {},
    chave = 'p135-cadastro',
    parceiro = PARCEIRO_AURORA,
  ) =>
    retaguarda({
      rota: '/admin/empresas',
      parceiro,
      chave,
      corpo: { cnpj: CNPJ, razaoSocial: 'Padaria Fictícia Ltda', ...campos },
    })
  const completos = { responsavel: 'Maria Fictícia', endereco: 'Rua Fictícia, 1' }
  const verificar = (
    empresa: string,
    resultado: 'validada' | 'recusada' = 'validada',
    chave = 'p135-verificacao',
    parceiro = PARCEIRO_AURORA,
  ) =>
    retaguarda({
      rota: '/admin/empresas/' + empresa + '/verificacao',
      parceiro,
      ator: OPERADOR_VALIDA,
      chave,
      corpo: { resultado, motivo: 'Validação fictícia QA' },
    })
  const abertura = (empresa: string, chave = 'p135-abertura', parceiro = PARCEIRO_AURORA) =>
    retaguarda({
      rota: '/admin/empresas/' + empresa + '/abertura-conta',
      parceiro,
      ator: OPERADOR_PEDE,
      chave,
      corpo: {},
    })
  const ler = (empresa: string, parceiro = PARCEIRO_AURORA) =>
    retaguarda({ rota: '/admin/empresas/' + empresa, parceiro })

  async function cadastrada(api: Api, campos: Record<string, unknown> = completos) {
    const resposta = await api.chamar(cadastrar(campos))
    expect(resposta.status).toBe(201)
    return empresaSchema.parse(resposta.corpo)
  }
  const trilhaDe = async (repo: RepositorioCore, parceiro: string) =>
    (await repo.trilha()).filter((linha) => linha.parceiro === parceiro)

  test('a · parceiro não habilitado: a etapa restrita é recusada e nada é criado', async () => {
    const { repo, api } = await montar()
    const antes = await ambiente.armazenado()
    const trilhaAntes = (await trilhaDe(repo, PARCEIRO_COMETA)).length

    // A empresa do Cometa está validada e completa; só falta o parceiro estar habilitado.
    const recusada = await api.chamar(abertura(EMPRESA_DO_COMETA.id, 'a-1', PARCEIRO_COMETA))
    expect(recusada).toMatchObject({ status: 404, corpo: { erro: 'parceiro_indisponivel' } })
    expect(JSON.stringify(recusada.corpo)).not.toContain(EMPRESA_DO_COMETA.id)
    // Cadastrar, validar e habilitar um parceiro que não existe também são recusados.
    const cadastro = await api.chamar(cadastrar(completos, 'a-2', PARCEIRO_COMETA))
    expect(cadastro).toMatchObject({ status: 404, corpo: { erro: 'parceiro_indisponivel' } })
    const validacao = await api.chamar(
      verificar(EMPRESA_DO_COMETA.id, 'validada', 'a-3', PARCEIRO_COMETA),
    )
    expect(validacao).toMatchObject({ status: 404, corpo: { erro: 'parceiro_indisponivel' } })
    const inexistente = await api.chamar(habilitar(PARCEIRO_INEXISTENTE, 'a-4'))
    expect(inexistente).toMatchObject({ status: 404, corpo: { erro: 'parceiro_indisponivel' } })

    // Nada foi criado: nenhuma conta, lançamento, operação, empresa, habilitação ou chave guardada.
    expect(await ambiente.armazenado()).toEqual(antes)
    const lida = await api.chamar(ler(EMPRESA_DO_COMETA.id, PARCEIRO_COMETA))
    expect(lida.corpo).toMatchObject({ validacao: 'validada', aberturaAceitaEm: null })
    // A tentativa recusada deixa rastro; nenhuma linha diz que a etapa foi aceita.
    const novas = (await trilhaDe(repo, PARCEIRO_COMETA)).slice(trilhaAntes)
    expect(novas.map((linha) => linha.acao)).toEqual(['empresa.abertura.recusar'])
    expect(novas[0]).toMatchObject({
      ator: OPERADOR_PEDE,
      depois: { erro: 'parceiro_indisponivel' },
    })
  })

  test('a · parceiro habilitado e depois suspenso: a etapa restrita é recusada e nada é criado', async () => {
    const { api } = await montar()
    expect((await api.chamar(habilitar())).status).toBe(201)
    const empresa = await cadastrada(api)
    expect((await api.chamar(verificar(empresa.id))).status).toBe(201)
    await api.fechar()
    await ambiente.suspender(PARCEIRO_AURORA)
    const repo = ambiente.reabrir()
    const reaberta = await abrirServidor(repo)
    abertos.push(reaberta)
    const antes = await ambiente.armazenado()
    const trilhaAntes = (await trilhaDe(repo, PARCEIRO_AURORA)).length

    const recusada = await reaberta.chamar(abertura(empresa.id, 'a-susp-1'))
    expect(recusada).toMatchObject({ status: 404, corpo: { erro: 'parceiro_indisponivel' } })
    expect(
      await reaberta.chamar(cadastrar({ ...completos, cnpj: '33444555000106' }, 'a-susp-2')),
    ).toMatchObject({ status: 404, corpo: { erro: 'parceiro_indisponivel' } })
    expect(await reaberta.chamar(verificar(empresa.id, 'validada', 'a-susp-3'))).toMatchObject({
      status: 404,
      corpo: { erro: 'parceiro_indisponivel' },
    })

    // Nada foi criado; só a linha de recusa entra na trilha.
    expect(await ambiente.armazenado()).toEqual(antes)
    const novas = (await trilhaDe(repo, PARCEIRO_AURORA)).slice(trilhaAntes)
    expect(novas.map((linha) => linha.acao)).toEqual(['empresa.abertura.recusar'])
  })

  test('a · só a retaguarda habilita: o token do BFF é recusado e nada muda', async () => {
    const { api } = await montar()
    const antes = await ambiente.armazenado()
    for (const pedido of [habilitar(), cadastrar(), abertura('qualquer')]) {
      const resposta = await api.chamar({ ...pedido, papel: 'bff' })
      expect(resposta).toMatchObject({ status: 401, corpo: { erro: 'nao_autenticado' } })
    }
    expect(await ambiente.armazenado()).toEqual(antes)
  })

  test('b · cadastro incompleto: recusa, diz o que falta e não cria conta', async () => {
    const { repo, api } = await montar()
    expect((await api.chamar(habilitar())).status).toBe(201)
    const empresa = await cadastrada(api, {}) // só CNPJ e razão social
    expect((await api.chamar(verificar(empresa.id))).status).toBe(201)
    const antes = await ambiente.armazenado()

    const recusada = await api.chamar(abertura(empresa.id, 'b-1'))
    expect(recusada.status).toBe(400)
    expect(recusada.corpo).toMatchObject({ erro: 'entrada_invalida' })
    expect(recusada.corpo.detalhes).toEqual([
      { campo: 'responsavel', problema: 'não informado' },
      { campo: 'endereco', problema: 'não informado' },
    ])
    expect(await ambiente.armazenado()).toEqual(antes)
    expect((await api.chamar(ler(empresa.id))).corpo).toMatchObject({ aberturaAceitaEm: null })
    const acoes = (await trilhaDe(repo, PARCEIRO_AURORA)).map((linha) => linha.acao)
    expect(acoes).not.toContain('empresa.abertura.aceitar')
    expect(acoes.at(-1)).toBe('empresa.abertura.recusar')

    // Completar o cadastro (mesmo CNPJ, chave nova) não duplica a empresa e libera a etapa.
    const completada = await api.chamar(cadastrar(completos, 'b-2'))
    expect(completada).toMatchObject({ status: 201, corpo: { id: empresa.id } })
    expect((await ambiente.armazenado()).empresas).toBe(antes.empresas)
    const aceita = await api.chamar(abertura(empresa.id, 'b-3'))
    expect(aceita.status).toBe(201)
  })

  test('b · empresa ainda não validada (ou recusada) não passa; outro parceiro não a enxerga', async () => {
    const { api } = await montar()
    await api.chamar(habilitar())
    const empresa = await cadastrada(api)
    expect(empresa.validacao).toBe('pendente')
    const antes = await ambiente.armazenado()

    const pendente = await api.chamar(abertura(empresa.id, 'b-pendente'))
    expect(pendente).toMatchObject({
      status: 422,
      corpo: { erro: 'ativacao_pendente', detalhes: [{ campo: 'empresa' }] },
    })
    expect((await api.chamar(verificar(empresa.id, 'recusada', 'b-recusa'))).status).toBe(201)
    const recusada = await api.chamar(abertura(empresa.id, 'b-recusada'))
    expect(recusada).toMatchObject({
      status: 422,
      corpo: { erro: 'ativacao_pendente', detalhes: [{ campo: 'empresa' }] },
    })
    expect((await ambiente.armazenado()).contas).toBe(antes.contas)

    // Empresa de outro parceiro é "não encontrada", sem vazar que existe.
    const deFora = await api.chamar(abertura(empresa.id, 'b-fora', PARCEIRO_COMETA))
    expect(deFora.status).toBe(404)
    const leitura = await api.chamar(ler(empresa.id, PARCEIRO_COMETA))
    expect(leitura.status).toBe(404)
    expect(JSON.stringify([deFora.corpo, leitura.corpo])).not.toContain(empresa.id)
  })

  test('c · parceiro habilitado e empresa validada: a etapa é aceita e a trilha diz quem habilitou e validou', async () => {
    const { repo, api } = await montar()
    const antes = await ambiente.armazenado()
    const habilitacao = await api.chamar(habilitar())
    expect(habilitacao).toMatchObject({
      status: 201,
      corpo: { parceiro: PARCEIRO_AURORA, habilitadoPor: OPERADOR_HABILITA },
    })
    const empresa = await cadastrada(api)
    const validada = await api.chamar(verificar(empresa.id))
    expect(validada.corpo).toMatchObject({ validacao: 'validada', validadoPor: OPERADOR_VALIDA })

    const aceita = await api.chamar(abertura(empresa.id))
    expect(aceita).toMatchObject({ status: 201, repetida: false })
    const corpo = aberturaAceitaSchema.parse(aceita.corpo)
    expect(corpo).toMatchObject({
      empresa: empresa.id,
      parceiro: PARCEIRO_AURORA,
      situacao: 'aceita',
      habilitadoPor: OPERADOR_HABILITA,
      validadoPor: OPERADOR_VALIDA,
      aceitaPor: OPERADOR_PEDE,
    })

    // A trilha guarda cada passo com o ator certo, e a aceitação cita quem habilitou e validou.
    const trilha = await trilhaDe(repo, PARCEIRO_AURORA)
    const por = (acao: string) => trilha.filter((linha) => linha.acao === acao)
    expect(por('parceiro.habilitar')).toHaveLength(1)
    expect(por('parceiro.habilitar')[0]).toMatchObject({ ator: OPERADOR_HABILITA })
    expect(por('empresa.verificar')).toHaveLength(1)
    expect(por('empresa.verificar')[0]).toMatchObject({
      ator: OPERADOR_VALIDA,
      depois: { validacao: 'validada' },
    })
    expect(por('empresa.abertura.aceitar')).toHaveLength(1)
    expect(por('empresa.abertura.aceitar')[0]).toMatchObject({
      ator: OPERADOR_PEDE,
      depois: {
        empresa: empresa.id,
        habilitadoPor: OPERADOR_HABILITA,
        validadoPor: OPERADOR_VALIDA,
      },
    })

    // Aceitar não cria conta, lançamento nem operação (o número da conta é decisão posterior).
    const depois = await ambiente.armazenado()
    expect(depois).toMatchObject({
      contas: antes.contas,
      lancamentos: antes.lancamentos,
      operacoes: antes.operacoes,
      empresas: antes.empresas + 1,
      habilitacoes: antes.habilitacoes + 1,
    })
    const guardada = await api.chamar(ler(empresa.id))
    expect(guardada.corpo).toMatchObject({ aberturaAceitaPor: OPERADOR_PEDE })
  })

  test('d · repetir os pedidos devolve o mesmo resultado e não duplica nada', async () => {
    const { repo, api } = await montar()
    const primeira = await api.chamar(habilitar())
    const empresa = await cadastrada(api)
    await api.chamar(verificar(empresa.id))
    const aceita = await api.chamar(abertura(empresa.id))
    expect(aceita.status).toBe(201)
    const armazenado = await ambiente.armazenado()
    const trilhaAntes = await trilhaDe(repo, PARCEIRO_AURORA)

    // Mesma chave: a resposta guardada volta, marcada como repetida.
    for (const [pedido, original] of [
      [habilitar(), primeira],
      [cadastrar(completos), { corpo: empresa }],
      [verificar(empresa.id), undefined],
      [abertura(empresa.id), aceita],
    ] as const) {
      const repetida = await api.chamar(pedido)
      expect(repetida).toMatchObject({ status: 201, repetida: true })
      if (original) expect(repetida.corpo).toEqual(original.corpo)
    }
    // Chave nova para o mesmo fato: o mesmo resultado, sem linha nova em lugar nenhum.
    const habilitada = await api.chamar(habilitar(PARCEIRO_AURORA, 'd-nova-1'))
    expect(habilitada.corpo).toEqual(primeira.corpo)
    const mesma = await api.chamar(cadastrar(completos, 'd-nova-2'))
    // A empresa é a mesma (com o estado de agora: já validada e com a etapa aceita).
    expect(mesma.corpo).toMatchObject({ id: empresa.id, cnpj: empresa.cnpj, validacao: 'validada' })
    const validada = await api.chamar(verificar(empresa.id, 'validada', 'd-nova-3'))
    expect(validada.status).toBe(201)
    const outra = await api.chamar(abertura(empresa.id, 'd-nova-4'))
    expect(outra).toMatchObject({ status: 201, repetida: false })
    expect(outra.corpo).toEqual(aceita.corpo)

    expect(await ambiente.armazenado()).toEqual({
      ...armazenado,
      idempotencia: armazenado.idempotencia + 4, // só as chaves novas; nenhum fato novo
    })
    expect(await trilhaDe(repo, PARCEIRO_AURORA)).toEqual(trilhaAntes)

    // A mesma chave com outro corpo é conflito, não uma segunda empresa.
    const conflito = await api.chamar(
      cadastrar({ ...completos, cnpj: '33444555000106' }, 'p135-cadastro'),
    )
    expect(conflito).toMatchObject({ status: 409, corpo: { erro: 'chave_em_uso' } })
    expect((await ambiente.armazenado()).empresas).toBe(armazenado.empresas)
  })

  test('d · pedidos iguais ao mesmo tempo, com chaves diferentes, geram uma só empresa e uma só aceitação', async () => {
    const { repo, api } = await montar()
    await api.chamar(habilitar())
    const antes = await ambiente.armazenado()
    const cadastros = await Promise.all(
      Array.from({ length: 5 }, (_, i) => api.chamar(cadastrar(completos, 'conc-c-' + i))),
    )
    const ids = new Set(cadastros.map((resposta) => resposta.corpo.id))
    expect(cadastros.every((resposta) => resposta.status === 201)).toBe(true)
    expect(ids.size).toBe(1)
    const [id] = [...ids] as string[]
    expect((await ambiente.armazenado()).empresas).toBe(antes.empresas + 1)
    await api.chamar(verificar(id!))
    const pedidos = await Promise.all(
      Array.from({ length: 5 }, (_, i) => api.chamar(abertura(id!, 'conc-a-' + i))),
    )
    expect(pedidos.every((resposta) => resposta.status === 201)).toBe(true)
    expect(new Set(pedidos.map((resposta) => JSON.stringify(resposta.corpo))).size).toBe(1)
    const aceitacoes = (await trilhaDe(repo, PARCEIRO_AURORA)).filter(
      (linha) => linha.acao === 'empresa.abertura.aceitar',
    )
    expect(aceitacoes).toHaveLength(1)
    expect((await ambiente.armazenado()).contas).toBe(antes.contas)
  })

  test('d · depois de reiniciar o Core, habilitação, validação e a chave continuam valendo', async () => {
    const { api } = await montar()
    await api.chamar(habilitar())
    const empresa = await cadastrada(api)
    await api.chamar(verificar(empresa.id))
    const aceita = await api.chamar(abertura(empresa.id))
    const antes = await ambiente.armazenado()
    await api.fechar()
    abertos.splice(abertos.indexOf(api), 1)

    const reaberto = await abrirServidor(ambiente.reabrir())
    abertos.push(reaberto)
    expect((await reaberto.chamar(ler(empresa.id))).corpo).toMatchObject({ validacao: 'validada' })
    const repetida = await reaberto.chamar(abertura(empresa.id))
    expect(repetida).toMatchObject({ status: 201, repetida: true })
    expect(repetida.corpo).toEqual(aceita.corpo)
    expect(await ambiente.armazenado()).toEqual(antes)
  })
}
