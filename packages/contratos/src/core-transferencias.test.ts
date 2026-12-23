import { describe, expect, it } from 'vitest'
import { catalogoErrosCore, rotasCoreV1 } from './core-fundacao.ts'
import { tiposOperacaoCore } from './core-contas.ts'
import {
  consultarTitularCoreSchema,
  executarAgendadosCoreSchema,
  filtrosTransferenciasCoreSchema,
  novaTransferenciaCoreSchema,
  resultadoTransferenciaCoreSchema,
  transferenciaDetalheCoreSchema,
} from './core-transferencias.ts'

// Fontes: SDD-04 (4.2, 4.3, 4.4 e 7) e core-mapa-aderencia-transferencias.md (item T-0a).
const destino = {
  banco: '999',
  agencia: '0001',
  numero: '12345-6',
  tipoConta: 'corrente',
  nome: 'Empresa Fictícia Ltda',
  documento: '11222333000181',
}
const pedido = {
  canal: 'TEF',
  destino,
  valorCentavos: 15000,
  data: '2026-12-23',
  finalidade: 'Pagamento de fornecedor',
}
const resumo = {
  id: 't-1',
  canal: 'TEF',
  destino: { ...destino, documento: '**.222.333/0001-**' },
  valorCentavos: 15000,
  finalidade: 'Pagamento de fornecedor',
  dataEfetivacao: '2026-12-23',
  agendada: false,
  situacao: 'efetivada',
  motivoSituacao: null,
  iniciadaPor: 'Maria Fictícia',
  criadaEm: '2026-12-23T10:00:00-03:00',
}
const lancamento = {
  id: 'l-1',
  data: '2026-12-23',
  canal: 'TEF',
  tipo: 'Transferência',
  contraparte: 'Conta 2',
  valor: -15000,
  status: 'efetivado',
  conta: 'atlas',
  descricao: 'Pagamento de fornecedor',
}
const operacao = {
  id: 'op-1',
  tipo: 'tef',
  estornoDe: null,
  dataContabil: '2026-12-23',
  efetivadaEm: '2026-12-23T10:00:00-03:00',
  lancamentos: [lancamento, { ...lancamento, id: 'l-2', conta: 'boreal', valor: 15000 }],
}
const rota = (id: string) => rotasCoreV1.find((item) => item.id === id)

describe('novaTransferenciaCoreSchema', () => {
  it('aceita a TEF com o destino completo', () => {
    expect(novaTransferenciaCoreSchema.safeParse(pedido).success).toBe(true)
  })
  it('só TEF, e sem confirmação até T-0c', () => {
    expect(novaTransferenciaCoreSchema.safeParse({ ...pedido, canal: 'TED' }).success).toBe(false)
    expect(novaTransferenciaCoreSchema.safeParse({ ...pedido, confirmacao: 'c-1' }).success).toBe(
      false,
    )
  })
  it('valor em centavos inteiros e positivos', () => {
    for (const valorCentavos of [0, -1, 10.5])
      expect(novaTransferenciaCoreSchema.safeParse({ ...pedido, valorCentavos }).success).toBe(
        false,
      )
  })
  it('recusa destino incompleto, documento fora do padrão e data inválida', () => {
    const { nome: _n, ...semNome } = destino
    expect(novaTransferenciaCoreSchema.safeParse({ ...pedido, destino: semNome }).success).toBe(
      false,
    )
    for (const documento of ['123', '112.223.330-00', '1122233300018'])
      expect(
        novaTransferenciaCoreSchema.safeParse({ ...pedido, destino: { ...destino, documento } })
          .success,
      ).toBe(false)
    expect(novaTransferenciaCoreSchema.safeParse({ ...pedido, data: '23/12/2026' }).success).toBe(
      false,
    )
    expect(novaTransferenciaCoreSchema.safeParse({ ...pedido, banco: '999' }).success).toBe(false)
  })
})

describe('resultado e detalhe', () => {
  it('traz as três variantes: efetivada, agendada e aprovação', () => {
    const aprovacao = {
      id: 'a-1',
      area: 'transacional',
      tipo: 'TEF',
      descricao: 'TEF acima da alçada',
      valorCentavos: 15000,
      situacao: 'pendente',
      criadaEm: '2026-12-23T10:00:00-03:00',
      criadaPor: 'Maria Fictícia',
      expiraEm: '2027-01-22T10:00:00-03:00',
      aprovacoesNecessarias: 2,
      votos: [],
      podeDecidir: false,
    }
    const agendada = { ...resumo, agendada: true, situacao: 'agendada' }
    for (const corpo of [
      { resultado: 'efetivada', transferencia: resumo, operacao },
      { resultado: 'agendada', transferencia: agendada },
      { resultado: 'aprovacao', transferencia: resumo, aprovacao },
    ])
      expect(resultadoTransferenciaCoreSchema.safeParse(corpo).success, corpo.resultado).toBe(true)
    expect(
      resultadoTransferenciaCoreSchema.safeParse({ resultado: 'efetivada', transferencia: resumo })
        .success,
    ).toBe(false)
  })
  it('o detalhe leva eventos e a operação (ou nulo)', () => {
    const detalhe = {
      ...resumo,
      eventos: [
        { situacao: 'efetivada', em: '2026-12-23T10:00:00-03:00', por: 'sistema', motivo: null },
      ],
      operacao,
      aprovacao: null,
    }
    expect(transferenciaDetalheCoreSchema.safeParse(detalhe).success).toBe(true)
    expect(transferenciaDetalheCoreSchema.safeParse({ ...detalhe, operacao: null }).success).toBe(
      true,
    )
  })
  it('tef é tipo de operação', () => {
    expect(tiposOperacaoCore).toContain('tef')
  })
})

describe('consultas', () => {
  it('filtros chegam como texto e dão números', () => {
    const filtros = filtrosTransferenciasCoreSchema.parse({
      situacao: 'agendada',
      de: '2026-12-01',
      ate: '2026-12-31',
      pagina: '2',
      tamanho: '50',
    })
    expect(filtros).toMatchObject({ pagina: 2, tamanho: 50 })
    expect(filtrosTransferenciasCoreSchema.safeParse({ tamanho: '101' }).success).toBe(false)
    expect(filtrosTransferenciasCoreSchema.safeParse({ situacao: 'x' }).success).toBe(false)
    expect(
      filtrosTransferenciasCoreSchema.safeParse({ de: '2026-12-31', ate: '2026-12-01' }).success,
    ).toBe(false)
  })
  it('titular pede agência e número, e nada mais', () => {
    expect(
      consultarTitularCoreSchema.safeParse({ agencia: '0001', numero: '12345-6' }).success,
    ).toBe(true)
    expect(consultarTitularCoreSchema.safeParse({ agencia: '0001' }).success).toBe(false)
    expect(
      consultarTitularCoreSchema.safeParse({ agencia: '0001', numero: '1', documento: '1' })
        .success,
    ).toBe(false)
  })
  it('a execução dos agendados aceita tentativa de 1 a 3', () => {
    for (const tentativa of [1, 2, 3])
      expect(executarAgendadosCoreSchema.safeParse({ tentativa }).success).toBe(true)
    for (const tentativa of [0, 4, 1.5])
      expect(executarAgendadosCoreSchema.safeParse({ tentativa }).success).toBe(false)
    expect(executarAgendadosCoreSchema.safeParse({}).success).toBe(true)
    expect(
      executarAgendadosCoreSchema.safeParse({ data: '2026-12-23', tentativa: 3 }).success,
    ).toBe(true)
  })
})

describe('rotas e catálogo', () => {
  it('registra as 7 rotas da TEF, com o `exige` certo', () => {
    const esperadas = {
      'contas.transferencias.criar': ['POST', '/core/v1/contas/{conta}/transferencias', false],
      'contas.transferencias.listar': ['GET', '/core/v1/contas/{conta}/transferencias', false],
      'contas.transferencias.titular': [
        'GET',
        '/core/v1/contas/{conta}/transferencias/titular',
        false,
      ],
      'contas.transferencias.obter': ['GET', '/core/v1/contas/{conta}/transferencias/{id}', false],
      'contas.transferencias.cancelar': [
        'POST',
        '/core/v1/contas/{conta}/transferencias/{id}/cancelamento',
        false,
      ],
      'admin.contas.transferencias.listar': [
        'GET',
        '/core/v1/admin/contas/{conta}/transferencias',
        true,
      ],
      'admin.agendados.executar': ['POST', '/core/v1/admin/agendados/executar', true],
    } as const
    for (const [id, [metodo, caminho, admin]] of Object.entries(esperadas)) {
      const r = rota(id)
      expect([r?.metodo, r?.caminho, r?.admin], id).toEqual([metodo, caminho, admin])
    }
  })
  it('só a execução dos agendados é somente demo; `titular` vem antes de `{id}`', () => {
    expect(rotasCoreV1.filter((r) => 'somenteDemo' in r).map((r) => r.id)).toContain(
      'admin.agendados.executar',
    )
    expect(
      rota('contas.transferencias.criar') && 'somenteDemo' in rota('contas.transferencias.criar')!,
    ).toBe(false)
    const ids = rotasCoreV1.map((r) => r.id)
    expect(ids.indexOf('contas.transferencias.titular')).toBeLessThan(
      ids.indexOf('contas.transferencias.obter'),
    )
  })
  it('a rota antiga continua como estava', () => {
    const antiga = rota('transferencias.criar')
    expect(antiga?.caminho).toBe('/core/v1/transferencias')
    expect(antiga?.status).toBe(201)
  })
  it('os códigos novos têm o status do SDD-04 7', () => {
    expect(catalogoErrosCore.destino_inexistente.status).toBe(404)
    expect(catalogoErrosCore.transferencia_inexistente.status).toBe(404)
    expect(catalogoErrosCore.nao_cancelavel.status).toBe(409)
    expect(catalogoErrosCore.destino_invalido.status).toBe(422)
    expect(catalogoErrosCore.muitas_consultas.status).toBe(429)
    // C10 (P-12): a falta de X-Motivo é `entrada_invalida`; `motivo_obrigatorio` não existe.
    expect('motivo_obrigatorio' in catalogoErrosCore).toBe(false)
    expect(rota('admin.contas.transferencias.listar')?.erros).toContain('entrada_invalida')
  })
})
