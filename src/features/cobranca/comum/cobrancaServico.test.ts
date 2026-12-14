// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { servicos } from '@/servicos'
import { encargosPadrao, type EmitirBoletos } from '@/servicos/contratos/cobranca'

const conta = 'atlas'

beforeEach(() => {
  localStorage.clear()
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2026-12-10T15:00:00Z'))
})

afterEach(() => {
  vi.useRealTimers()
  localStorage.clear()
})

describe('Serviço de cobrança', () => {
  it('emite uma vez por solicitação, guarda o pagador e não reutiliza nosso número após troca de cedente', async () => {
    const pedido: EmitirBoletos = {
      conta,
      solicitacaoId: 'teste-emissao',
      pagador: {
        tipo: 'novo',
        salvar: true,
        dados: {
          nome: 'Estúdio Monte de Algodão',
          documento: '123.456.789-09',
          email: 'estudio@example.test',
          endereco: 'Rua Trilha de Maio, 15',
          cep: '00000-009',
        },
      },
      boletos: [
        {
          cedenteId: '1',
          tipo: 'simples',
          valor: 180.65,
          vencimento: '2026-12-11',
          descricao: 'Serviço de diagramação',
          encargos: encargosPadrao,
        },
      ],
    }
    const [[boleto], repetido] = await Promise.all([
      servicos.cobranca.emitir(pedido),
      servicos.cobranca.emitir(pedido),
    ])
    expect(repetido).toEqual([boleto])
    expect(
      (await servicos.cobranca.listarPagadores({ conta })).some((p) => p.id === boleto.pagador.id),
    ).toBe(true)
    expect(
      (await servicos.cobranca.listarPagadores({ conta: 'nova-rota' })).some(
        (p) => p.id === boleto.pagador.id,
      ),
    ).toBe(false)
    await servicos.cobranca.acaoEmLote({
      conta,
      ids: [boleto.id],
      acao: { tipo: 'trocar-cedente', cedenteId: '2' },
    })
    const [proximo] = await servicos.cobranca.emitir({
      ...pedido,
      solicitacaoId: 'teste-emissao-2',
    })
    expect(Number(proximo.nossoNumero)).toBe(Number(boleto.nossoNumero) + 1)
  })

  it('pagador novo com documento já salvo e outros dados: o boleto leva os dados confirmados e o cadastro não muda', async () => {
    const emitir = (solicitacaoId: string, email: string, endereco: string, salvar: boolean) =>
      servicos.cobranca.emitir({
        conta,
        solicitacaoId,
        pagador: {
          tipo: 'novo',
          salvar,
          dados: {
            nome: 'Estúdio Monte de Algodão',
            documento: '123.456.789-09',
            email,
            endereco,
            cep: '00000-009',
          },
        },
        boletos: [
          {
            cedenteId: '1',
            tipo: 'simples',
            valor: 90,
            vencimento: '2026-12-11',
            descricao: 'Serviço',
            encargos: encargosPadrao,
          },
        ],
      })
    await emitir('dup-1', 'antigo@example.test', 'Rua Antiga, 1', true)
    const [cadastrado] = (await servicos.cobranca.listarPagadores({ conta })).filter(
      (p) => p.documento === '123.456.789-09',
    )
    const [boleto] = await emitir('dup-2', 'novo@example.test', 'Avenida Nova, 200', true)

    expect(boleto.pagador).toMatchObject({
      id: cadastrado.id,
      email: 'novo@example.test',
      endereco: 'Avenida Nova, 200',
    })
    const depois = (await servicos.cobranca.listarPagadores({ conta })).filter(
      (p) => p.documento === '123.456.789-09',
    )
    expect(depois).toEqual([cadastrado])
    expect(depois[0]).toMatchObject({ email: 'antigo@example.test', endereco: 'Rua Antiga, 1' })
  })

  it('preserva o boleto durante uma falha do razão e credita a conta uma vez na nova tentativa', async () => {
    const {
      itens: [boleto],
    } = await servicos.cobranca.listarBoletos({ conta, status: 'a-vencer', tamanho: 1 })
    const pedido = { conta, ids: [boleto.id], acao: { tipo: 'simular-pagamento' as const } }
    const antes = await servicos.lancamentos.saldo({ conta })
    localStorage.setItem('ib:servicos-falha', 'lancamentos')
    await expect(servicos.cobranca.acaoEmLote(pedido)).rejects.toMatchObject({
      codigo: 'indisponivel',
    })
    expect(await servicos.cobranca.obterBoleto({ conta, id: boleto.id })).toMatchObject({
      status: 'a-vencer',
    })
    localStorage.removeItem('ib:servicos-falha')
    const [primeira, repetida] = await Promise.all([
      servicos.cobranca.acaoEmLote(pedido),
      servicos.cobranca.acaoEmLote(pedido),
    ])
    expect(primeira.boletos[0]).toMatchObject({ status: 'pago', valorPago: boleto.valor })
    expect(repetida.boletos).toEqual(primeira.boletos)
    const depois = await servicos.lancamentos.saldo({ conta })
    expect(depois.saldo - antes.saldo).toBeCloseTo(boleto.valor, 2)
    expect(await servicos.lancamentos.obter({ conta, id: `cobranca-${boleto.id}` })).toMatchObject({
      canal: 'Cobrança',
      status: 'efetivado',
      valor: boleto.valor,
      origem: { id: boleto.id },
    })
  })

  it('envia a instrução do operador para a fila e a aplica depois da aprovação', async () => {
    const {
      itens: [boleto],
    } = await servicos.cobranca.listarBoletos({ conta, status: 'vencido', tamanho: 1 })
    const resultado = await servicos.cobranca.acaoEmLote({
      conta,
      ids: [boleto.id],
      acao: { tipo: 'negativar' },
      instrucao: { usuario: 'usuario-luciana', solicitacaoId: 'teste-negativacao' },
    })
    expect(resultado).toMatchObject({
      alterados: 0,
      aprovacaoId: 'cobranca-instrucao-teste-negativacao',
    })
    expect(await servicos.cobranca.obterBoleto({ conta, id: boleto.id })).toMatchObject({
      status: 'vencido',
    })
    const { itens } = await servicos.aprovacoes.listar({
      conta,
      status: 'pendente',
      tipo: 'Instrução de cobrança',
    })
    expect(itens.some((p) => p.id === resultado.aprovacaoId)).toBe(true)
    const antes = await servicos.lancamentos.saldo({ conta })
    await servicos.aprovacoes.aprovarEmLote({
      conta,
      ids: ['cobranca-instrucao-teste-negativacao'],
    })
    expect(await servicos.cobranca.obterBoleto({ conta, id: boleto.id })).toMatchObject({
      status: 'negativado',
    })
    expect(await servicos.lancamentos.saldo({ conta })).toEqual(antes)
  })
  it('prorrogação pedida pela Gestão segue a mesma alçada: sem usuário é recusada, do operador vai para a fila', async () => {
    const {
      itens: [boleto],
    } = await servicos.cobranca.listarBoletos({ conta, status: 'a-vencer', tamanho: 1 })
    const acao = { tipo: 'prorrogar' as const, vencimento: '2027-01-15' }
    await expect(
      servicos.cobranca.acaoEmLote({ conta, ids: [boleto.id], acao }),
    ).rejects.toMatchObject({ codigo: 'validacao' })
    const resultado = await servicos.cobranca.acaoEmLote({
      conta,
      ids: [boleto.id],
      acao,
      instrucao: { usuario: 'usuario-luciana', solicitacaoId: 'teste-prorrogacao-gestao' },
    })
    expect(resultado).toMatchObject({
      alterados: 0,
      aprovacaoId: 'cobranca-instrucao-teste-prorrogacao-gestao',
    })
    expect(await servicos.cobranca.obterBoleto({ conta, id: boleto.id })).toMatchObject({
      vencimento: boleto.vencimento,
    })
  })
})
