import { describe, expect, it } from 'vitest'
import {
  boletoCoreV1Schema,
  cedenteCoreSchema,
  dadosEmissaoCoreSchema,
  emitirBoletosCoreSchema,
  encargosCoreSchema,
  filtrosBoletosCoreSchema,
  filtrosPagadoresCoreSchema,
  filtrosResumoCoreSchema,
  novoCedenteCoreSchema,
  paginaBoletosCoreSchema,
  resumoCarteiraCoreSchema,
  rotasCobranca,
  salvarPagadorCoreSchema,
  situacaoCedenteCoreSchema,
} from './core-cobranca.ts'
import { catalogoErrosCore, codigoErroCoreSchema } from './core-comum.ts'
import { rotasCoreV1 } from './core-fundacao.ts'

// Dados fictícios. CPF de teste com dígitos válidos.
const pagador = {
  nome: 'Comercial Horizonte',
  documento: '52998224725',
  email: 'financeiro@horizonte.example',
  cep: '01310-100',
  endereco: 'Rua das Palmeiras, 100',
}
const encargos = { jurosPbMes: 100, multaPb: 200, descontoPb: 0 }
const emissao = {
  cedenteId: 'ced-1',
  valorCentavos: 15_000,
  vencimento: '2026-12-30',
  descricao: 'Mensalidade',
  encargos,
}
const boleto = {
  id: 'b-1',
  conta: 'atlas',
  nossoNumero: '0000000012',
  cedente: { id: 'ced-1', nome: 'Atlas Comércio' },
  pagador: { ...pagador, grupo: 'Sem grupo' },
  tipo: 'simples',
  valorOriginalCentavos: 15_000,
  valorCentavos: 15_000,
  valorAtualCentavos: 15_000,
  vencimento: '2026-12-30',
  descricao: 'Mensalidade',
  encargos,
  situacao: 'aberto',
  status: 'a-vencer',
  protestado: false,
  negativado: false,
  negociado: false,
  emitidoEm: '2026-12-23T10:00:00-03:00',
  linhaDigitavel: '1'.repeat(47),
  codigoBarras: '2'.repeat(44),
}

const novosCodigos = [
  'cedente_inexistente',
  'pagador_inexistente',
  'grupo_inexistente',
  'grupo_existente',
  'codigo_cedente_em_uso',
  'vencimento_invalido',
  'desconto_invalido',
  'cedente_inativo',
  'serie_invalida',
  'nosso_numero_esgotado',
] as const

describe('cedente', () => {
  it('a retaguarda cria com nome, documento só em dígitos, código de até 8 dígitos e motivo', () => {
    const novo = {
      nome: 'Atlas Comércio',
      documento: '11222333000181',
      codigoCedente: '123456',
      motivo: 'Cadastro inicial',
    }
    expect(novoCedenteCoreSchema.safeParse(novo).success).toBe(true)
    const invalidos = [
      { ...novo, documento: '11.222.333/0001-81' },
      { ...novo, documento: '123' },
      { ...novo, codigoCedente: '123456789' },
      { ...novo, codigoCedente: 'AB' },
      { ...novo, motivo: '' },
      { ...novo, parceiro: 'outro' },
    ]
    for (const dados of invalidos)
      expect(novoCedenteCoreSchema.safeParse(dados).success).toBe(false)
  })
  it('a resposta traz conta, código e situação; a situação só aceita ativo e inativo', () => {
    const cedente = {
      id: 'ced-1',
      nome: 'Atlas Comércio',
      conta: 'atlas',
      codigoCedente: '123456',
      situacao: 'ativo',
    }
    expect(cedenteCoreSchema.safeParse(cedente).success).toBe(true)
    expect(cedenteCoreSchema.safeParse({ ...cedente, situacao: 'suspenso' }).success).toBe(false)
    expect(situacaoCedenteCoreSchema.safeParse({ situacao: 'inativo' }).success).toBe(true)
    expect(situacaoCedenteCoreSchema.safeParse({ situacao: 'x' }).success).toBe(false)
    expect(situacaoCedenteCoreSchema.safeParse({}).success).toBe(false)
  })
})

describe('pagador e grupo', () => {
  it('salvar exige telefone com DDD nos dados e aceita grupo opcional', () => {
    const dados = { ...pagador, telefone: '(11) 91234-5678' }
    expect(salvarPagadorCoreSchema.safeParse({ dados }).success).toBe(true)
    expect(salvarPagadorCoreSchema.safeParse({ dados, grupo: 'Clientes' }).success).toBe(true)
    expect(salvarPagadorCoreSchema.safeParse({ dados: pagador }).success).toBe(false)
    expect(
      salvarPagadorCoreSchema.safeParse({ dados: { ...dados, documento: '11111111111' } }).success,
    ).toBe(false)
    expect(salvarPagadorCoreSchema.safeParse({ dados, grupo: '' }).success).toBe(false)
    expect(salvarPagadorCoreSchema.safeParse({ dados, conta: 'atlas' }).success).toBe(false)
  })
  it('a consulta aceita busca e grupo, e recusa campo desconhecido', () => {
    expect(filtrosPagadoresCoreSchema.safeParse({}).success).toBe(true)
    expect(filtrosPagadoresCoreSchema.safeParse({ busca: 'Horizonte', grupo: 'A' }).success).toBe(
      true,
    )
    expect(filtrosPagadoresCoreSchema.safeParse({ busca: 'x'.repeat(101) }).success).toBe(false)
    expect(filtrosPagadoresCoreSchema.safeParse({ conta: 'atlas' }).success).toBe(false)
  })
})

describe('emissão', () => {
  it('aceita o pedido do SDD-07 4.5, com pagador cadastrado ou novo', () => {
    const base = { tipo: 'simples', boletos: [emissao] }
    expect(
      emitirBoletosCoreSchema.safeParse({
        ...base,
        pagador: { tipo: 'cadastrado', id: 'p-1' },
      }).success,
    ).toBe(true)
    expect(
      emitirBoletosCoreSchema.safeParse({
        ...base,
        solicitacaoId: 'pedido-1',
        pagador: { tipo: 'novo', dados: pagador, salvar: true },
      }).success,
    ).toBe(true)
  })
  it('recusa pedido vazio, com mais de 120 boletos, tipo ou campo desconhecido', () => {
    const base = { tipo: 'simples', pagador: { tipo: 'cadastrado', id: 'p-1' }, boletos: [emissao] }
    const invalidos = [
      { ...base, boletos: [] },
      { ...base, boletos: Array.from({ length: 121 }, () => emissao) },
      { ...base, tipo: 'avulso' },
      { ...base, solicitacaoId: 'com espaço' },
      { ...base, conta: 'atlas' },
      { ...base, pagador: { tipo: 'novo', dados: pagador } },
    ]
    for (const dados of invalidos)
      expect(emitirBoletosCoreSchema.safeParse(dados).success).toBe(false)
  })
  it('o valor é inteiro em centavos, de R$ 1,00 a R$ 99.999.999,99', () => {
    const valida = (valorCentavos: number) =>
      dadosEmissaoCoreSchema.safeParse({ ...emissao, valorCentavos }).success
    expect(valida(100)).toBe(true)
    expect(valida(9_999_999_999)).toBe(true)
    expect(valida(99)).toBe(false)
    expect(valida(10_000_000_000)).toBe(false)
    expect(valida(150.5)).toBe(false)
    expect(dadosEmissaoCoreSchema.safeParse({ ...emissao, valor: 150 }).success).toBe(false)
  })
  it('encargos em pontos-base, nos limites de RC-16 a RC-18', () => {
    expect(encargosCoreSchema.safeParse(encargos).success).toBe(true)
    expect(
      encargosCoreSchema.safeParse({ ...encargos, descontoPb: 500, descontoAte: '2026-12-20' })
        .success,
    ).toBe(true)
    const invalidos = [
      { ...encargos, jurosPbMes: 101 },
      { ...encargos, multaPb: 201 },
      { ...encargos, descontoPb: 9901 },
      { ...encargos, multaPb: -1 },
      { ...encargos, multaPb: 1.5 },
      { jurosPbMes: 0, multaPb: 0 },
    ]
    for (const dados of invalidos) expect(encargosCoreSchema.safeParse(dados).success).toBe(false)
  })
  it('a regra de descontoAte é do servidor (422 desconto_invalido, CB-08), não do esquema', () => {
    expect(encargosCoreSchema.safeParse({ ...encargos, descontoPb: 500 }).success).toBe(true)
  })
})

describe('boleto do Core', () => {
  it('aceita o boleto do SDD-07 4.5 e o detalhe com histórico', () => {
    expect(boletoCoreV1Schema.safeParse(boleto).success).toBe(true)
    expect(
      boletoCoreV1Schema.safeParse({
        ...boleto,
        historico: [{ descricao: 'Boleto emitido', data: '2026-12-23T10:00:00-03:00' }],
      }).success,
    ).toBe(true)
  })
  it('situação própria e status derivado do portal, com em-registro e recusado', () => {
    for (const situacao of ['em_registro', 'recusado', 'aberto', 'pago', 'cancelado'])
      expect(boletoCoreV1Schema.safeParse({ ...boleto, situacao }).success, situacao).toBe(true)
    for (const status of ['em-registro', 'recusado', 'vencido', 'pago', 'cancelado'])
      expect(boletoCoreV1Schema.safeParse({ ...boleto, status }).success, status).toBe(true)
    expect(boletoCoreV1Schema.safeParse({ ...boleto, situacao: 'compensado' }).success).toBe(false)
    expect(boletoCoreV1Schema.safeParse({ ...boleto, status: 'aberto' }).success).toBe(false)
  })
  it('dinheiro em centavos inteiros; o pagador do boleto pode não ter id', () => {
    expect(boletoCoreV1Schema.safeParse({ ...boleto, valorAtualCentavos: 150.5 }).success).toBe(
      false,
    )
    expect(boletoCoreV1Schema.safeParse({ ...boleto, valorAtualCentavos: 0 }).success).toBe(false)
    expect(boletoCoreV1Schema.safeParse({ ...boleto, valor: 150 }).success).toBe(true) // extra ignorado
    expect(
      boletoCoreV1Schema.safeParse({ ...boleto, pagador: { ...boleto.pagador, id: 'p-1' } })
        .success,
    ).toBe(true)
  })
  it('nosso número de 10 dígitos, linha de 47 e código de barras de 44', () => {
    expect(boletoCoreV1Schema.safeParse({ ...boleto, nossoNumero: '000101-2' }).success).toBe(false)
    expect(
      boletoCoreV1Schema.safeParse({ ...boleto, linhaDigitavel: '1'.repeat(46) }).success,
    ).toBe(false)
    expect(boletoCoreV1Schema.safeParse({ ...boleto, codigoBarras: '2'.repeat(43) }).success).toBe(
      false,
    )
  })
})

describe('lista e resumo', () => {
  it('filtros chegam como texto e viram número', () => {
    expect(
      filtrosBoletosCoreSchema.parse({
        status: 'vencido',
        pagina: '2',
        tamanho: '50',
        de: '2026-12-01',
        ate: '2026-12-31',
      }),
    ).toEqual({ status: 'vencido', pagina: 2, tamanho: 50, de: '2026-12-01', ate: '2026-12-31' })
    expect(filtrosBoletosCoreSchema.safeParse({ status: 'recorrencias' }).success).toBe(true)
  })
  it('filtros recusam página zero, tamanho acima de 100, datas invertidas e conta', () => {
    const invalidos = [
      { pagina: '0' },
      { tamanho: '101' },
      { de: '2026-12-31', ate: '2026-12-01' },
      { status: 'aberto' },
      { conta: 'atlas' },
    ]
    for (const dados of invalidos)
      expect(filtrosBoletosCoreSchema.safeParse(dados).success, JSON.stringify(dados)).toBe(false)
  })
  it('a página traz as contagens da mesma consulta', () => {
    const pagina = {
      itens: [boleto],
      total: 1,
      pagina: 1,
      tamanho: 20,
      contagens: { todos: 1, 'a-vencer': 1, 'em-registro': 0, recusado: 0 },
    }
    expect(paginaBoletosCoreSchema.safeParse(pagina).success).toBe(true)
    expect(paginaBoletosCoreSchema.safeParse({ ...pagina, contagens: { aberto: 1 } }).success).toBe(
      false,
    )
  })
  it('o resumo exige período, e todo valor sai em centavos inteiros', () => {
    expect(filtrosResumoCoreSchema.safeParse({ periodo: '30' }).success).toBe(true)
    expect(filtrosResumoCoreSchema.safeParse({ periodo: 'total', cedenteId: 'c' }).success).toBe(
      true,
    )
    expect(filtrosResumoCoreSchema.safeParse({}).success).toBe(false)
    expect(filtrosResumoCoreSchema.safeParse({ periodo: '10' }).success).toBe(false)
    const total = { quantidade: 2, valorCentavos: 30_000 }
    const resumo = {
      aVencer: total,
      vencidos: { quantidade: 0, valorCentavos: 0 },
      pagos: total,
      recebidosPorDia: [{ dia: '2026-12-22', valorCentavos: 15_000 }],
      proximosVencimentos: [boleto],
      pagadoresEmAtraso: [
        { id: 'p-1', nome: 'Horizonte', grupo: 'A', valorCentavos: 15_000, boletoId: 'b-1' },
      ],
      gruposEmAtraso: [{ grupo: 'A', valorCentavos: 15_000 }],
    }
    expect(resumoCarteiraCoreSchema.safeParse(resumo).success).toBe(true)
    expect(
      resumoCarteiraCoreSchema.safeParse({
        ...resumo,
        aVencer: { quantidade: 1, valorCentavos: 1.5 },
      }).success,
    ).toBe(false)
    expect(
      resumoCarteiraCoreSchema.safeParse({
        ...resumo,
        gruposEmAtraso: [{ grupo: 'A', valor: 150 }],
      }).success,
    ).toBe(false)
  })
})

describe('rotas da onda 1', () => {
  const ids = [
    'cobranca.cedentes',
    'cobranca.pagadores.listar',
    'cobranca.pagadores.criar',
    'cobranca.pagadores.atualizar',
    'cobranca.grupos.listar',
    'cobranca.grupos.criar',
    'cobranca.grupos.adicionar',
    'cobranca.boletos.emitir',
    'cobranca.boletos.listar',
    'cobranca.boletos.obter',
    'cobranca.resumo',
    'admin.cobranca.cedentes.criar',
    'admin.cobranca.cedentes.situacao',
  ]
  it('são as 13 do mapa e estão registradas em rotasCoreV1, uma vez cada', () => {
    expect(rotasCobranca.map((rota) => rota.id)).toEqual(ids)
    const registradas = rotasCoreV1.map((rota) => rota.id)
    for (const id of ids) expect(registradas.filter((outro) => outro === id)).toHaveLength(1)
  })
  it('as do IB ficam sob a conta e exigem o produto; as da retaguarda são admin', () => {
    for (const rota of rotasCobranca) {
      if (rota.admin) {
        expect(rota.caminho.startsWith('/core/v1/admin/contas/{conta}/cedentes'), rota.id).toBe(
          true,
        )
        expect(rota.erros as readonly string[], rota.id).not.toContain('produto_indisponivel')
      } else {
        expect(rota.caminho.startsWith('/core/v1/contas/{conta}/cobranca/'), rota.id).toBe(true)
        expect(rota.erros as readonly string[], rota.id).toContain('produto_indisponivel')
      }
      expect(rota.erros as readonly string[], rota.id).toContain('conta_inexistente')
    }
  })
  it('só GET e POST; escrita não usa a chave no corpo (vem no Idempotency-Key)', () => {
    for (const rota of rotasCobranca) {
      expect(['GET', 'POST']).toContain(rota.metodo)
      expect('chaveNoCorpo' in rota, rota.id).toBe(false)
    }
  })
  it('emitir devolve 201 e lista os erros da emissão; atualizar e situação devolvem 200', () => {
    const rota = (id: string) => rotasCobranca.find((item) => item.id === id)!
    expect(rota('cobranca.boletos.emitir').status).toBe(201)
    for (const erro of [
      'cedente_inexistente',
      'pagador_inexistente',
      'vencimento_invalido',
      'desconto_invalido',
      'cedente_inativo',
      'serie_invalida',
      'nosso_numero_esgotado',
      'valor_acima_do_limite',
      'conta_indisponivel',
    ])
      expect(rota('cobranca.boletos.emitir').erros as readonly string[]).toContain(erro)
    expect(rota('cobranca.pagadores.atualizar').status).toBe(200)
    expect(rota('admin.cobranca.cedentes.situacao').status).toBe(200)
    expect(rota('admin.cobranca.cedentes.criar').status).toBe(201)
    expect(rota('cobranca.boletos.obter').erros as readonly string[]).toContain(
      'boleto_inexistente',
    )
  })
})

describe('códigos novos do catálogo (SDD-07 7)', () => {
  it('têm status e mensagem do SDD', () => {
    for (const codigo of novosCodigos)
      expect(codigoErroCoreSchema.safeParse(codigo).success, codigo).toBe(true)
    expect(catalogoErrosCore.cedente_inexistente).toEqual({
      status: 404,
      mensagem: 'Cedente não encontrado.',
    })
    for (const codigo of ['pagador_inexistente', 'grupo_inexistente'] as const)
      expect(catalogoErrosCore[codigo].status).toBe(404)
    for (const codigo of ['grupo_existente', 'codigo_cedente_em_uso'] as const)
      expect(catalogoErrosCore[codigo].status).toBe(409)
    for (const codigo of [
      'vencimento_invalido',
      'desconto_invalido',
      'cedente_inativo',
      'serie_invalida',
      'nosso_numero_esgotado',
    ] as const)
      expect(catalogoErrosCore[codigo].status).toBe(422)
    expect(catalogoErrosCore.desconto_invalido.mensagem).toBe(
      'Informe uma data de desconto até o vencimento.',
    )
  })
})
