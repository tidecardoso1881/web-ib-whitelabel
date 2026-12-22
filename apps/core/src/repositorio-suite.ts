import { expect, test } from 'vitest'
import { contaCoreSchema, lancamentoCoreSchema } from '@ib/contratos/core-contas'
import { catalogoErrosCore } from '@ib/contratos/core-fundacao'
import { ErroCore } from './erro.ts'
import type { Contexto, RepositorioCore } from './repositorio.ts'
import type { GanchosTrilha } from './trilha.ts'

// Suíte única do repositório (SDD-00, 10.2 F2): a mesma lista de casos roda contra o arquivo e contra o
// Postgres. Só usa a interface `RepositorioCore`; nada aqui lê o arquivo ou o banco.

export interface OpcoesFabrica {
  /** Instante do relógio do repositório (a data contábil sai dele). */
  agora: Date
  ganchos?: GanchosTrilha
}
/** Devolve um repositório com a semente restaurada e o relógio fixado. */
export type FabricaRepositorio = (opcoes: OpcoesFabrica) => Promise<RepositorioCore>

const AGORA = new Date('2026-12-20T15:00:00Z')
const ATLAS = 24_893_015
const NOVA_ROTA = 108_241_790
const ATELIE = 1_820_460

let contador = 0
const contexto = (chave?: string, extra: Partial<Contexto> = {}): Contexto => ({
  ator: 'operador:ana',
  canal: 'web',
  requisicao: 'req-' + ++contador,
  rota: 'teste.escrita',
  ...(chave && { chave }),
  ...extra,
})
const transferencia = (extra: Record<string, unknown> = {}) => ({
  origem: 'atlas',
  destino: 'nova-rota',
  valorCentavos: 300,
  descricao: 'Entrega',
  ...extra,
})

export function suiteRepositorio(fabrica: FabricaRepositorio) {
  async function montar(ganchos?: GanchosTrilha) {
    const repo = await fabrica({ agora: AGORA, ganchos })
    const demo = repo.doParceiro('demo')
    const saldo = async (conta: string) => (await demo.conta(conta)).saldo
    return { repo, demo, saldo }
  }

  test('semente: contas, situação e configuração do parceiro demo', async () => {
    const { demo } = await montar()
    expect(await demo.situacao()).toEqual({ situacao: 'ativo', configurado: true })
    expect(await demo.listarContas()).toEqual([
      expect.objectContaining({ id: 'atlas', saldo: ATLAS }),
      expect.objectContaining({ id: 'nova-rota', saldo: NOVA_ROTA }),
      expect.objectContaining({ id: 'atelie-verde', saldo: ATELIE }),
    ])
    contaCoreSchema.array().parse(await demo.listarContas())
    expect((await demo.configuracao()).versao).toBe(1)
    await expect(demo.conta('nao-existe')).rejects.toMatchObject({ erro: 'conta_inexistente' })
    // Conta interna nunca aparece para o chamador (R-11).
    await expect(demo.conta('interna:demo:abertura')).rejects.toMatchObject({
      erro: 'conta_inexistente',
    })
  })

  test('parceiro desconhecido: leitura e escrita recusam; a situação vem nula', async () => {
    const { repo } = await montar()
    const outro = repo.doParceiro('outro')
    expect(await outro.situacao()).toBeNull()
    await expect(outro.listarContas()).rejects.toMatchObject({ erro: 'parceiro_indisponivel' })
    await expect(outro.transferir(transferencia(), contexto('k-outro'))).rejects.toMatchObject({
      erro: 'parceiro_indisponivel',
    })
  })

  test('extrato: do mais novo ao mais antigo, com filtro de período', async () => {
    const { demo } = await montar()
    const itens = await demo.lancamentos('atlas', {})
    expect(itens.map((item) => item.id)).toEqual(['atlas-m1', 'atlas-m2', 'atlas-abertura'])
    lancamentoCoreSchema.array().parse(itens)
    expect(itens[0]).toMatchObject({
      valor: -520_000,
      saldoApos: ATLAS,
      dataContabil: '2026-12-20',
      status: 'efetivado',
    })
    expect(await demo.lancamentos('atlas', { de: '2026-12-21' })).toEqual([])
    expect(await demo.lancamentos('atlas', { ate: '2026-12-19' })).toEqual([])
    expect(await demo.lancamentos('atlas', { de: '2026-12-20', ate: '2026-12-20' })).toHaveLength(3)
    await expect(demo.lancamentos('nao-existe', {})).rejects.toMatchObject({
      erro: 'conta_inexistente',
    })
  })

  test('transferência move o saldo e grava as duas partidas', async () => {
    const { demo, saldo } = await montar()
    const resposta = await demo.transferir(transferencia(), contexto('k-1'))
    expect(resposta).toMatchObject({ status: 201, repetida: false })
    const comprovante = resposta.corpo
    expect(comprovante.operacao).toMatchObject({ id: comprovante.id, tipo: 'transferencia' })
    expect(comprovante.operacao?.lancamentos).toHaveLength(2)
    expect(await saldo('atlas')).toBe(ATLAS - 300)
    expect(await saldo('nova-rota')).toBe(NOVA_ROTA + 300)
    const [novo] = await demo.lancamentos('atlas', {})
    expect(novo).toMatchObject({
      tipo: 'TEF enviada',
      valor: -300,
      saldoApos: ATLAS - 300,
      operacao: comprovante.id,
      origem: { modulo: 'transferencias', id: comprovante.id },
    })
  })

  test('idempotência: repetir devolve o mesmo; outro pedido com a mesma chave dá chave_em_uso', async () => {
    const { demo, saldo } = await montar()
    const primeira = await demo.transferir(transferencia(), contexto('k-2'))
    const repetida = await demo.transferir(transferencia(), contexto('k-2'))
    expect(repetida).toMatchObject({ status: primeira.status, repetida: true })
    expect(repetida.corpo).toEqual(primeira.corpo)
    expect(await saldo('atlas')).toBe(ATLAS - 300)
    await expect(
      demo.transferir(transferencia({ valorCentavos: 301 }), contexto('k-2')),
    ).rejects.toMatchObject({ erro: 'chave_em_uso' })
    // Outro ator com a mesma chave também não recebe a resposta alheia.
    await expect(
      demo.transferir(transferencia(), contexto('k-2', { ator: 'operador:bia' })),
    ).rejects.toMatchObject({ erro: 'chave_em_uso' })
  })

  test('erro de negócio com chave é guardado e repetido; sem chave, sobe como erro', async () => {
    const { demo, saldo } = await montar()
    const pedido = transferencia({ origem: 'atelie-verde', valorCentavos: ATELIE + 1 })
    const primeira = await demo.transferir(pedido, contexto('k-3'))
    expect(primeira).toMatchObject({
      status: catalogoErrosCore.saldo_insuficiente.status,
      repetida: false,
      corpo: { erro: 'saldo_insuficiente' },
    })
    const repetida = await demo.transferir(pedido, contexto('k-3'))
    expect(repetida).toMatchObject({ status: primeira.status, repetida: true })
    expect(repetida.corpo).toEqual(primeira.corpo)
    expect(await saldo('atelie-verde')).toBe(ATELIE)
    await expect(demo.transferir(pedido, contexto())).rejects.toBeInstanceOf(ErroCore)
    await expect(
      demo.transferir(transferencia({ destino: 'nao-existe' }), contexto()),
    ).rejects.toMatchObject({ erro: 'conta_inexistente' })
  })

  test('ajuste a crédito e a débito usa a conta interna como contrapartida', async () => {
    const { demo, saldo } = await montar()
    const credito = await demo.ajustar(
      { conta: 'atlas', tipo: 'credito', valorCentavos: 500, motivo: 'Correção' },
      contexto('k-4'),
    )
    expect(credito).toMatchObject({ status: 201, corpo: { valor: 500, tipo: 'Ajuste a crédito' } })
    expect(await saldo('atlas')).toBe(ATLAS + 500)
    await demo.ajustar(
      { conta: 'atlas', tipo: 'debito', valorCentavos: 200, motivo: 'Taxa' },
      contexto('k-5'),
    )
    expect(await saldo('atlas')).toBe(ATLAS + 300)
    await expect(
      demo.ajustar(
        { conta: 'atelie-verde', tipo: 'debito', valorCentavos: ATELIE + 1, motivo: 'Demais' },
        contexto(),
      ),
    ).rejects.toMatchObject({ erro: 'saldo_insuficiente' })
  })

  test('estorno refaz os lançamentos com sinal trocado, uma vez só', async () => {
    const { demo, saldo } = await montar()
    const original = (await demo.transferir(transferencia(), contexto('k-6'))).corpo
    const estorno = await demo.estornar(
      { operacao: original.id, motivo: 'Engano' },
      contexto('k-7'),
    )
    expect(estorno).toMatchObject({
      status: 201,
      corpo: { tipo: 'estorno', estornoDe: original.id },
    })
    expect(await saldo('atlas')).toBe(ATLAS)
    expect(await saldo('nova-rota')).toBe(NOVA_ROTA)
    await expect(
      demo.estornar({ operacao: original.id, motivo: 'De novo' }, contexto()),
    ).rejects.toMatchObject({ erro: 'ja_estornada' })
    await expect(
      demo.estornar({ operacao: 'atlas-abertura-op', motivo: 'Abertura' }, contexto()),
    ).rejects.toMatchObject({ erro: 'estorno_invalido' })
    await expect(
      demo.estornar({ operacao: 'nao-existe', motivo: 'Nada' }, contexto()),
    ).rejects.toMatchObject({ erro: 'operacao_inexistente' })
  })

  test('boleto: lista, filtra e compensa uma vez só', async () => {
    const { demo, saldo } = await montar()
    expect(await demo.listarBoletos()).toHaveLength(4)
    expect((await demo.listarBoletos()).map((item) => item.id)).toEqual([
      'atlas-000101-2',
      'nova-rota-000102-0',
      'atlas-000103-9',
      'nova-rota-000104-7',
    ])
    expect(await demo.listarBoletos('compensado')).toEqual([])
    const compensado = await demo.compensar('atlas-000101-2', contexto('k-8'))
    expect(compensado).toMatchObject({ status: 200, corpo: { status: 'compensado' } })
    expect(await saldo('atlas')).toBe(ATLAS + 125_035)
    expect(await demo.listarBoletos('compensado')).toHaveLength(1)
    // Outra chave, mesmo boleto: nada muda e nada é lançado de novo.
    await demo.compensar('atlas-000101-2', contexto('k-9'))
    expect(await saldo('atlas')).toBe(ATLAS + 125_035)
    await expect(demo.compensar('nao-existe', contexto())).rejects.toMatchObject({
      erro: 'boleto_inexistente',
    })
  })

  test('configuração: nova versão com trava otimista, e o produto desligado vale na hora', async () => {
    const { demo } = await montar()
    const { dados } = await demo.configuracao()
    const nova = {
      versaoAtual: 1,
      dados: { ...dados, produtos: ['extrato' as const] },
      motivo: 'Teste',
    }
    const gravada = await demo.gravarConfiguracao(nova, contexto('k-10'))
    expect(gravada).toMatchObject({ status: 201, corpo: { versao: 2, criadoPor: 'operador:ana' } })
    expect((await demo.configuracao()).versao).toBe(2)
    await expect(demo.gravarConfiguracao(nova, contexto())).rejects.toMatchObject({
      erro: 'conflito_versao',
    })
    await expect(demo.transferir(transferencia(), contexto())).rejects.toMatchObject({
      erro: 'produto_indisponivel',
    })
  })

  test('trilha: efetivação, recusa guardada e acesso; restaurar zera tudo', async () => {
    const { repo, demo } = await montar()
    expect((await repo.trilha()).map((linha) => linha.acao)).toEqual(['semente.restaurar'])
    const comprovante = (
      await demo.transferir(transferencia(), contexto('k-11', { motivo: 'Cobrança' }))
    ).corpo
    await demo.transferir(
      transferencia({ origem: 'atelie-verde', valorCentavos: ATELIE + 1 }),
      contexto('k-12'),
    )
    await repo.registrarTrilha({
      parceiro: 'demo',
      acao: 'acesso_dado_cliente',
      ator: 'operador:ana',
      requisicao: 'req-acesso',
      motivo: 'Atendimento',
      depois: { rota: 'contas.obter' },
    })
    const linhas = await repo.trilha()
    expect(linhas.map((linha) => linha.acao)).toEqual([
      'semente.restaurar',
      'operacao.efetivar',
      'operacao.recusar',
      'acesso_dado_cliente',
    ])
    expect(linhas.map((linha) => linha.seq)).toEqual([1, 2, 3, 4])
    expect(linhas[1]).toMatchObject({
      parceiro: 'demo',
      ator: 'operador:ana',
      canal: 'web',
      motivo: 'Cobrança',
      operacao: comprovante.id,
      depois: { tipo: 'transferencia' },
    })
    expect(linhas[2]).toMatchObject({ depois: { erro: 'saldo_insuficiente' }, operacao: null })
    expect(linhas[3]).toMatchObject({ motivo: 'Atendimento', antes: null })

    await repo.restaurar(contexto())
    expect((await repo.trilha()).map((linha) => [linha.seq, linha.acao])).toEqual([
      [1, 'semente.restaurar'],
    ])
    expect(await demo.conta('atlas')).toMatchObject({ saldo: ATLAS })
    // A chave usada antes da restauração volta a ser nova.
    expect(await demo.transferir(transferencia(), contexto('k-11'))).toMatchObject({
      status: 201,
      repetida: false,
    })
  })

  test('falha ao gravar a trilha desfaz a operação inteira (R-16)', async () => {
    const { demo, saldo } = await montar({
      antesDeGravar: (linha) => {
        if (linha.acao === 'operacao.efetivar') throw new Error('falha simulada')
      },
    })
    await expect(demo.transferir(transferencia(), contexto('k-13'))).rejects.toThrow(
      'falha simulada',
    )
    expect(await saldo('atlas')).toBe(ATLAS)
    expect(await demo.lancamentos('atlas', {})).toHaveLength(3)
    // Nada ficou guardado: a mesma chave executa de novo.
    await expect(demo.transferir(transferencia(), contexto('k-13'))).rejects.toThrow(
      'falha simulada',
    )
  })

  test('a saúde responde', async () => {
    const { repo } = await montar()
    await expect(repo.saude()).resolves.toBeUndefined()
  })

  test('T-23: dois pedidos iguais ao mesmo tempo viram uma só operação e duas respostas iguais', async () => {
    const { demo, saldo } = await montar()
    const [a, b] = await Promise.all([
      demo.transferir(transferencia(), contexto('k-corrida')),
      demo.transferir(transferencia(), contexto('k-corrida')),
    ])
    expect(a.status).toBe(b.status)
    expect(a.corpo).toEqual(b.corpo)
    expect([a.repetida, b.repetida].sort()).toEqual([false, true])
    expect(await saldo('atlas')).toBe(ATLAS - 300)
    expect(await demo.lancamentos('atlas', {})).toHaveLength(4)
  })

  test('T-29: 20 débitos que cabem 10 vezes no saldo dão 10 sucessos, 10 recusas e saldo zero', async () => {
    const { demo, saldo } = await montar()
    const valor = ATELIE / 10
    const respostas = await Promise.all(
      Array.from({ length: 20 }, (_, indice) =>
        demo.transferir(
          transferencia({ origem: 'atelie-verde', destino: 'atlas', valorCentavos: valor }),
          contexto('k-debito-' + indice),
        ),
      ),
    )
    expect(respostas.filter((item) => item.status === 201)).toHaveLength(10)
    expect(
      respostas.filter((item) => item.status === catalogoErrosCore.saldo_insuficiente.status),
    ).toHaveLength(10)
    expect(await saldo('atelie-verde')).toBe(0)
    expect(await saldo('atlas')).toBe(ATLAS + ATELIE)
  })

  test('T-30: transferências cruzadas ao mesmo tempo não travam e o total se conserva', async () => {
    const { demo, saldo } = await montar()
    const pedidos = Array.from({ length: 40 }, (_, indice) =>
      indice % 2
        ? demo.transferir(
            transferencia({ origem: 'nova-rota', destino: 'atlas', valorCentavos: 100 }),
            contexto('k-cruz-' + indice),
          )
        : demo.transferir(transferencia({ valorCentavos: 100 }), contexto('k-cruz-' + indice)),
    )
    const respostas = await Promise.allSettled(pedidos)
    for (const resposta of respostas)
      if (resposta.status === 'rejected')
        // No máximo `503 tente_novamente`, nunca defeito (500).
        expect(resposta.reason).toMatchObject({ erro: 'tente_novamente' })
    const feitas = respostas.filter((item) => item.status === 'fulfilled').length
    const idas = respostas.filter((item, indice) => item.status === 'fulfilled' && !(indice % 2))
    expect(feitas).toBeGreaterThan(0)
    expect(await saldo('atlas')).toBe(ATLAS - idas.length * 100 + (feitas - idas.length) * 100)
    expect((await saldo('atlas')) + (await saldo('nova-rota'))).toBe(ATLAS + NOVA_ROTA)
  })
}
