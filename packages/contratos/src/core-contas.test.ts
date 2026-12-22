import { describe, expect, it } from 'vitest'
import {
  catalogoErrosCore,
  detalhesAtivacaoPendenteSchema,
  erroCoreSchema,
  rotasCoreV1,
  type RotaCore,
} from './core-fundacao.ts'
import {
  consultaSaldoCoreSchema,
  filtrosExtratoCoreSchema,
  lancamentoExtratoCoreSchema,
  paginaExtratoCoreSchema,
  saldoCoreSchema,
} from './core-contas.ts'
import { gerarOpenApiCore } from './openapi-core.ts'

// Item C-0 do mapa core-mapa-aderencia-contas.md: saldo, extrato e lançamento (dados fictícios).
const rota = (id: string): RotaCore | undefined =>
  (rotasCoreV1 as readonly RotaCore[]).find((r) => r.id === id)

const lancamento = {
  id: 'lanc-ficticio-1',
  data: '2026-12-10',
  canal: 'Pix',
  tipo: 'Pix recebido',
  contraparte: 'Loja Fictícia',
  valor: 1500,
  status: 'efetivado',
  descricao: 'Pix recebido de Loja Fictícia',
  conta: 'conta-ficticia',
  operacao: 'op-ficticia-1',
  saldoApos: 1500,
  dataContabil: '2026-12-10',
}

describe('C-0 · rotas novas no registro', () => {
  it('a · contas.saldo, contas.extrato e contas.lancamento existem, só de leitura, no IB', () => {
    const esperado = {
      'contas.saldo': ['GET', '/core/v1/contas/{conta}/saldo', saldoCoreSchema],
      'contas.extrato': ['GET', '/core/v1/contas/{conta}/extrato', paginaExtratoCoreSchema],
      'contas.lancamento': [
        'GET',
        '/core/v1/contas/{conta}/lancamentos/{lancamento}',
        lancamentoExtratoCoreSchema,
      ],
    } as const
    for (const [id, [metodo, caminho, resposta]] of Object.entries(esperado)) {
      const r = rota(id)
      expect(r, id).toBeDefined()
      expect(r).toMatchObject({ metodo, caminho, status: 200, escrita: false, admin: false })
      expect(r?.resposta, id).toBe(resposta)
      expect(r?.erros, id).toContain('conta_inexistente')
    }
    expect(rota('contas.lancamento')?.erros).toContain('lancamento_inexistente')
  })

  it('a · contas.obter e contas.lancamentos ficam como estavam (o BFF usa as duas)', () => {
    expect(rota('contas.obter')).toMatchObject({
      caminho: '/core/v1/contas/{conta}',
      erros: ['nao_autenticado', 'conta_inexistente', 'parceiro_indisponivel'],
    })
    expect(rota('contas.lancamentos')).toMatchObject({
      caminho: '/core/v1/contas/{conta}/lancamentos',
      erros: ['entrada_invalida', 'nao_autenticado', 'conta_inexistente', 'parceiro_indisponivel'],
    })
    expect(Object.keys(rota('contas.lancamentos')?.consulta?.shape ?? {})).toEqual(['de', 'ate'])
  })

  it('a · as três rotas estão no OpenAPI, com os componentes novos', () => {
    const doc = gerarOpenApiCore() as {
      paths: Record<string, Record<string, { operationId: string; parameters: unknown[] }>>
      components: { schemas: Record<string, unknown> }
    }
    expect(doc.paths['/core/v1/contas/{conta}/saldo'].get.operationId).toBe('contas.saldo')
    expect(doc.paths['/core/v1/contas/{conta}/extrato'].get.operationId).toBe('contas.extrato')
    expect(doc.paths['/core/v1/contas/{conta}/lancamentos/{lancamento}'].get.operationId).toBe(
      'contas.lancamento',
    )
    for (const nome of ['SaldoCore', 'LancamentoExtratoCore', 'PaginaExtratoCore'])
      expect(doc.components.schemas[nome], nome).toBeDefined()
    const canais = doc.paths['/core/v1/contas/{conta}/extrato'].get.parameters.find(
      (p) => (p as { name?: string }).name === 'canais',
    )
    expect(canais).toMatchObject({ in: 'query', style: 'form', explode: false })
  })
})

describe('C-0 · catálogo de erros', () => {
  it('b · lancamento_inexistente (404) e ativacao_pendente (422) existem', () => {
    expect(catalogoErrosCore.lancamento_inexistente.status).toBe(404)
    expect(catalogoErrosCore.ativacao_pendente.status).toBe(422)
  })

  it('b · nenhum código antigo saiu do catálogo', () => {
    const antigos = [
      'entrada_invalida',
      'idempotencia_ausente',
      'nao_autenticado',
      'sem_permissao',
      'produto_indisponivel',
      'nao_encontrado',
      'conta_inexistente',
      'operacao_inexistente',
      'boleto_inexistente',
      'parceiro_indisponivel',
      'chave_em_uso',
      'ja_estornada',
      'conflito_versao',
      'boleto_cancelado',
      'saldo_insuficiente',
      'saldo_invalido',
      'valor_acima_do_limite',
      'estorno_invalido',
      'conta_indisponivel',
      'erro_interno',
      'tente_novamente',
    ]
    expect(Object.keys(catalogoErrosCore)).toEqual(expect.arrayContaining(antigos))
  })

  it('b · ativacao_pendente traz detalhes com empresa e master', () => {
    const detalhes = [
      { campo: 'empresa', problema: 'validacao_pendente' },
      { campo: 'master', problema: 'ausente' },
    ]
    expect(detalhesAtivacaoPendenteSchema.parse(detalhes)).toEqual(detalhes)
    expect(detalhesAtivacaoPendenteSchema.safeParse([detalhes[1]]).success).toBe(true)
    expect(detalhesAtivacaoPendenteSchema.safeParse([]).success).toBe(false)
    expect(detalhesAtivacaoPendenteSchema.safeParse([detalhes[0], detalhes[0]]).success).toBe(false)
    expect(
      detalhesAtivacaoPendenteSchema.safeParse([{ campo: 'cnpj', problema: 'x' }]).success,
    ).toBe(false)
    const corpo = { erro: 'ativacao_pendente', mensagem: 'm', requisicao: 'r-1', detalhes }
    expect(erroCoreSchema.safeParse(corpo).success).toBe(true)
  })

  it('b · as rotas de abertura, aprovação e liberação podem devolver ativacao_pendente', () => {
    for (const id of ['admin.empresas.abertura', 'admin.pedidos.aprovar', 'admin.contas.liberar']) {
      expect(rota(id)?.erros, id).toContain('ativacao_pendente')
      expect(rota(id)?.erros, id).toContain('sem_permissao')
    }
  })
})

describe('C-0 · saldo', () => {
  it('c · traz contábil, bloqueado e disponível em centavos (P-9: bloqueado 0)', () => {
    const saldo = { conta: 'conta-ficticia', saldo: 1500, bloqueado: 0, disponivel: 1500, em: null }
    expect(saldoCoreSchema.parse(saldo)).toEqual(saldo)
    expect(saldoCoreSchema.safeParse({ ...saldo, saldo: 15.5 }).success).toBe(false)
    expect(saldoCoreSchema.safeParse({ ...saldo, bloqueado: -1 }).success).toBe(false)
    expect(saldoCoreSchema.safeParse({ ...saldo, em: '2026-12-10' }).success).toBe(true)
  })

  it('c · a consulta aceita em com data, e só isso', () => {
    expect(consultaSaldoCoreSchema.parse({})).toEqual({})
    expect(consultaSaldoCoreSchema.parse({ em: '2026-12-10' })).toEqual({ em: '2026-12-10' })
    expect(consultaSaldoCoreSchema.safeParse({ em: '10/12/2026' }).success).toBe(false)
    expect(consultaSaldoCoreSchema.safeParse({ outro: '1' }).success).toBe(false)
  })
})

describe('C-0 · extrato', () => {
  it('d · filtros chegam como texto da URL e saem convertidos', () => {
    const filtros = filtrosExtratoCoreSchema.parse({
      de: '2026-12-01',
      ate: '2026-12-20',
      canais: 'Pix,TED',
      movimento: 'entradas',
      minCentavos: '100',
      maxCentavos: '5000',
      q: ' loja ',
      pagina: '2',
      tamanho: '50',
      ateVersao: '37',
    })
    expect(filtros).toEqual({
      de: '2026-12-01',
      ate: '2026-12-20',
      canais: ['Pix', 'TED'],
      movimento: 'entradas',
      minCentavos: 100,
      maxCentavos: 5000,
      q: 'loja',
      pagina: 2,
      tamanho: 50,
      ateVersao: 37,
    })
    expect(filtrosExtratoCoreSchema.parse({})).toEqual({})
  })

  it('d · recusa filtro inválido', () => {
    const invalidos = [
      { de: '2026-12-20', ate: '2026-12-01' },
      { minCentavos: '500', maxCentavos: '100' },
      { canais: 'Pix,Fax' },
      { pagina: '0' },
      { tamanho: '101' },
      { tamanho: '-1' },
      { ateVersao: '1.5' },
      { movimento: 'futuros' },
      { campoNovo: 'x' },
    ]
    for (const filtro of invalidos)
      expect(filtrosExtratoCoreSchema.safeParse(filtro).success, JSON.stringify(filtro)).toBe(false)
  })

  it('d · a página tem itens, total, página, tamanho, totais e ateVersao (P-10)', () => {
    const pagina = {
      itens: [lancamento],
      total: 1,
      pagina: 1,
      tamanho: 20,
      de: '2026-11-21',
      ate: '2026-12-20',
      entradas: 1500,
      saidas: 0,
      saldoInicial: 0,
      saldoFinal: 1500,
      ateVersao: 1,
    }
    expect(paginaExtratoCoreSchema.parse(pagina)).toEqual(pagina)
    const { ateVersao: _sem, ...semCorte } = pagina
    expect(paginaExtratoCoreSchema.safeParse(semCorte).success).toBe(false)
  })

  it('P-11 · o lançamento traz operacao, saldoApos e dataContabil, obrigatórios', () => {
    expect(lancamentoExtratoCoreSchema.parse(lancamento)).toEqual(lancamento)
    for (const campo of ['operacao', 'saldoApos', 'dataContabil'] as const) {
      const { [campo]: _fora, ...resto } = lancamento
      expect(lancamentoExtratoCoreSchema.safeParse(resto).success, campo).toBe(false)
    }
  })
})
