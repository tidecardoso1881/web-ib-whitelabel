import { describe, expect, it } from 'vitest'
import { catalogoErrosCore, codigoErroCoreSchema } from './core-comum.ts'
import { rotasCoreV1 } from './core-fundacao.ts'
import {
  cadastrarChaveCoreSchema,
  chaveDictSimuladaCoreSchema,
  chavePixCoreSchema,
  consultaPixCoreSchema,
  consultarPixCoreSchema,
  destinoPixCoreSchema,
  posseChaveCoreSchema,
  rotasPix,
  salvarChaveDictSimuladaCoreSchema,
  situacaoChaveCoreSchema,
} from './core-pix.ts'

// Dados fictícios.
const agora = '2026-12-23T12:00:00-03:00'
const chave = {
  id: 'k-1',
  tipo: 'celular',
  valor: '+5511999990000',
  situacao: 'aguardando_posse',
  motivoSituacao: null,
  criadaEm: agora,
  posse: { expiraEm: agora, tentativasRestantes: 3 },
}
const destino = {
  ispb: '99000001',
  instituicao: 'Banco Fictício',
  agencia: '0001',
  numero: '12345-6',
  tipoConta: 'corrente',
  nome: 'Comercial Horizonte',
  documento: '**.***.***/0001-**',
  pessoa: 'pj',
  chave: { tipo: 'email', valor: 'p***@banco.example' },
}

describe('chave', () => {
  it('tem as seis situações do mapa, e só elas', () => {
    expect(situacaoChaveCoreSchema.options).toEqual([
      'aguardando_posse',
      'registrando',
      'ativa',
      'excluida',
      'expirada',
      'recusada',
    ])
  })
  it('lê a chave, com posse só enquanto aguarda o código', () => {
    expect(chavePixCoreSchema.safeParse(chave).success).toBe(true)
    expect(chavePixCoreSchema.safeParse({ ...chave, situacao: 'ativa', posse: null }).success).toBe(
      true,
    )
    expect(chavePixCoreSchema.safeParse({ ...chave, situacao: 'transferida' }).success).toBe(false)
    expect(chavePixCoreSchema.safeParse({ ...chave, tipo: 'cpf' }).success).toBe(false)
  })
  it('cadastrar não tem `confirmacao` até a T-S1 e não aceita campo a mais', () => {
    expect(
      cadastrarChaveCoreSchema.safeParse({ tipo: 'email', valor: 'a@b.example' }).success,
    ).toBe(true)
    for (const corpo of [
      { tipo: 'email', valor: 'a@b.example', confirmacao: 'c-1' },
      { tipo: 'email', valor: 'a@b.example', extra: 1 },
    ])
      expect(cadastrarChaveCoreSchema.safeParse(corpo).success).toBe(false)
  })
  it('`valor` só pode faltar na chave aleatória; `cpf` não é tipo de conta PJ', () => {
    expect(cadastrarChaveCoreSchema.safeParse({ tipo: 'aleatoria' }).success).toBe(true)
    for (const tipo of ['cnpj', 'email', 'celular'])
      expect(cadastrarChaveCoreSchema.safeParse({ tipo }).success, tipo).toBe(false)
    expect(cadastrarChaveCoreSchema.safeParse({ tipo: 'cpf', valor: '52998224725' }).success).toBe(
      false,
    )
    expect(cadastrarChaveCoreSchema.safeParse({ tipo: 'email', valor: '' }).success).toBe(false)
    expect(
      cadastrarChaveCoreSchema.safeParse({ tipo: 'email', valor: 'a'.repeat(78) }).success,
    ).toBe(false)
  })
  it('a posse é um código de seis dígitos', () => {
    expect(posseChaveCoreSchema.safeParse({ codigo: '123456' }).success).toBe(true)
    for (const codigo of ['12345', '1234567', 'abcdef', '12 456', ''])
      expect(posseChaveCoreSchema.safeParse({ codigo }).success, codigo).toBe(false)
    expect(posseChaveCoreSchema.safeParse({ codigo: '123456', confirmacao: 'x' }).success).toBe(
      false,
    )
  })
})

describe('consulta', () => {
  it('é por chave ou por código, e só por um', () => {
    expect(consultarPixCoreSchema.safeParse({ via: 'chave', chave: 'a@b.example' }).success).toBe(
      true,
    )
    expect(consultarPixCoreSchema.safeParse({ via: 'codigo', payload: '000201...' }).success).toBe(
      true,
    )
    for (const corpo of [
      { via: 'chave' },
      { via: 'codigo', chave: 'a@b.example' },
      { via: 'chave', chave: 'a@b.example', payload: 'x' },
      { via: 'qr', payload: 'x' },
      { via: 'codigo', payload: 'x'.repeat(513) },
      { via: 'chave', chave: 'a'.repeat(78) },
    ])
      expect(consultarPixCoreSchema.safeParse(corpo).success, JSON.stringify(corpo)).toBe(false)
  })
  it('a resposta traz o destino mascarado, a validade e a tarifa em centavos', () => {
    const consulta = {
      id: 'q-1',
      expiraEm: agora,
      destino,
      codigo: null,
      tarifaPrevistaCentavos: 0,
    }
    expect(consultaPixCoreSchema.safeParse(consulta).success).toBe(true)
    const porCodigo = {
      ...consulta,
      codigo: {
        tipo: 'dinamico',
        txid: 'ABC',
        valorCentavos: 1050,
        valorAlteravel: false,
        vencimento: '2027-01-10',
        descricao: 'Mensalidade',
      },
    }
    expect(consultaPixCoreSchema.safeParse(porCodigo).success).toBe(true)
    for (const ruim of [
      { ...consulta, tarifaPrevistaCentavos: -1 },
      { ...consulta, tarifaPrevistaCentavos: 0.5 },
      { ...porCodigo, codigo: { ...porCodigo.codigo, valorCentavos: 0 } },
      { ...consulta, destino: { ...destino, ispb: '123' } },
    ])
      expect(consultaPixCoreSchema.safeParse(ruim).success).toBe(false)
    expect(destinoPixCoreSchema.safeParse({ ...destino, chave: null }).success).toBe(true)
  })
})

describe('simulação do DICT', () => {
  const sim = {
    valor: 'pix@banco.example',
    tipo: 'email',
    ispb: '99000001',
    instituicao: 'Banco Fictício',
    agencia: '0001',
    numero: '12345',
    tipoConta: 'corrente',
    nome: 'Empresa Fictícia',
    documento: '11222333000181',
  }
  it('o comportamento padrão é `aceita` e a chave nasce ativa', () => {
    expect(salvarChaveDictSimuladaCoreSchema.parse(sim)).toMatchObject({
      comportamento: 'aceita',
      ativa: true,
    })
  })
  it('aceita os quatro comportamentos e recusa o resto', () => {
    for (const comportamento of ['aceita', 'rejeita', 'sem_resposta', 'lenta'])
      expect(salvarChaveDictSimuladaCoreSchema.safeParse({ ...sim, comportamento }).success).toBe(
        true,
      )
    for (const ruim of [
      { comportamento: 'quebra' },
      { documento: '123' },
      { ispb: '1' },
      { parceiro: 'demo' },
    ])
      expect(salvarChaveDictSimuladaCoreSchema.safeParse({ ...sim, ...ruim }).success).toBe(false)
  })
  it('a resposta devolve o que ficou gravado', () => {
    expect(
      chaveDictSimuladaCoreSchema.safeParse({
        ...sim,
        comportamento: 'rejeita',
        motivoRejeicao: 'AC03',
        ativa: true,
        atualizadaEm: agora,
      }).success,
    ).toBe(true)
  })
})

describe('rotas (PX-K0)', () => {
  const ids = [
    'pix.chaves.listar',
    'pix.chaves.cadastrar',
    'pix.chaves.posse',
    'pix.chaves.posse.reenviar',
    'pix.chaves.excluir',
    'pix.consultas.criar',
    'admin.sim.dict.chaves.salvar',
  ]
  const rota = (id: string) => rotasPix.find((item) => item.id === id)!
  it('são as sete do mapa e estão registradas em rotasCoreV1, uma vez cada', () => {
    expect(rotasPix.map((item) => item.id)).toEqual(ids)
    const registradas = rotasCoreV1.map((item) => item.id)
    for (const id of ids) expect(registradas.filter((outro) => outro === id)).toHaveLength(1)
  })
  it('só GET e POST: a exclusão é POST .../exclusao e a simulação do DICT é POST', () => {
    for (const item of rotasPix) expect(['GET', 'POST']).toContain(item.metodo)
    expect(rota('pix.chaves.excluir')).toMatchObject({
      metodo: 'POST',
      caminho: '/core/v1/contas/{conta}/pix/chaves/{id}/exclusao',
    })
    expect(rota('admin.sim.dict.chaves.salvar')).toMatchObject({
      metodo: 'POST',
      caminho: '/core/v1/admin/sim/dict/chaves',
    })
  })
  it('as do cliente ficam sob a conta e exigem o produto; a simulação é admin e só em demo', () => {
    for (const item of rotasPix) {
      if (item.admin) {
        expect(item.somenteDemo, item.id).toBe(true)
        expect(item.erros as readonly string[], item.id).toContain('nao_encontrado')
        expect(item.erros as readonly string[], item.id).not.toContain('produto_indisponivel')
      } else {
        expect(item.caminho.startsWith('/core/v1/contas/{conta}/pix/'), item.id).toBe(true)
        expect('somenteDemo' in item, item.id).toBe(false)
        expect(item.erros as readonly string[], item.id).toEqual(
          expect.arrayContaining(['conta_inexistente', 'produto_indisponivel']),
        )
      }
    }
  })
  it('escrita exige chave de idempotência no cabeçalho; leitura não', () => {
    for (const item of rotasPix) {
      expect('chaveNoCorpo' in item, item.id).toBe(false)
      expect(item.escrita, item.id).toBe(item.metodo === 'POST')
      if (item.escrita)
        expect(item.erros as readonly string[], item.id).toContain('idempotencia_ausente')
    }
  })
  it('status: cadastrar e consultar dão 201; posse, reenvio, exclusão e a simulação, 200', () => {
    expect(rota('pix.chaves.cadastrar').status).toBe(201)
    expect(rota('pix.consultas.criar').status).toBe(201)
    for (const id of ['pix.chaves.posse', 'pix.chaves.posse.reenviar', 'pix.chaves.excluir'])
      expect(rota(id).status, id).toBe(200)
    expect(rota('admin.sim.dict.chaves.salvar').status).toBe(200)
  })
  it('cada rota lista os erros do SDD-05 4.2 e todo erro existe no catálogo', () => {
    const erros = (id: string) => rota(id).erros as readonly string[]
    for (const codigo of [
      'chave_ja_na_conta',
      'chave_em_outra_conta',
      'chave_invalida',
      'documento_da_chave',
      'limite_de_chaves',
      'fora_do_horario_chave',
      'conta_indisponivel',
    ])
      expect(erros('pix.chaves.cadastrar'), codigo).toContain(codigo)
    for (const codigo of ['chave_sem_posse_pendente', 'codigo_posse_invalido', 'posse_bloqueada'])
      expect(erros('pix.chaves.posse'), codigo).toContain(codigo)
    for (const codigo of ['chave_sem_posse_pendente', 'muitas_consultas'])
      expect(erros('pix.chaves.posse.reenviar'), codigo).toContain(codigo)
    for (const codigo of [
      'chave_inexistente',
      'cobranca_paga',
      'cobranca_indisponivel',
      'codigo_pix_invalido',
      'modalidade_nao_aceita',
      'muitas_consultas',
      'dict_indisponivel',
    ])
      expect(erros('pix.consultas.criar'), codigo).toContain(codigo)
    for (const item of rotasPix)
      for (const codigo of item.erros)
        expect(codigoErroCoreSchema.safeParse(codigo).success, `${item.id}: ${codigo}`).toBe(true)
  })
})

describe('códigos novos do catálogo (SDD-05 7)', () => {
  it('têm o status e a mensagem do SDD', () => {
    expect(catalogoErrosCore.chave_inexistente).toEqual({
      status: 404,
      mensagem: 'Chave Pix não encontrada.',
    })
    expect(catalogoErrosCore.chave_ja_na_conta.status).toBe(409)
    expect(catalogoErrosCore.chave_em_outra_conta.status).toBe(409)
    expect(catalogoErrosCore.chave_sem_posse_pendente.status).toBe(409)
    expect(catalogoErrosCore.cobranca_paga.status).toBe(409)
    expect(catalogoErrosCore.cobranca_indisponivel.status).toBe(409)
    for (const codigo of [
      'chave_invalida',
      'documento_da_chave',
      'limite_de_chaves',
      'codigo_posse_invalido',
      'posse_bloqueada',
      'fora_do_horario_chave',
      'codigo_pix_invalido',
      'modalidade_nao_aceita',
    ] as const)
      expect(catalogoErrosCore[codigo].status, codigo).toBe(422)
    expect(catalogoErrosCore.dict_indisponivel.status).toBe(503)
  })
  it('`muitas_consultas` vem da T-0a e não foi duplicado', () => {
    expect(Object.keys(catalogoErrosCore).filter((c) => c === 'muitas_consultas')).toHaveLength(1)
    expect(catalogoErrosCore.muitas_consultas.status).toBe(429)
  })
})
