import { describe, expect, it } from 'vitest'
import {
  comprovanteCoreSchema,
  contaCoreSchema,
  lancamentoCoreSchema,
  transferenciaCoreSchema,
} from './core-contas.ts'
import {
  atorCoreSchema,
  catalogoErrosCore,
  centavosPositivosSchema,
  centavosSchema,
  chaveIdempotenciaSchema,
  codigoErroCoreSchema,
  configuracaoParceiroSchema,
  configuracaoParceiroVersaoSchema,
  erroCoreSchema,
  estornoCoreSchema,
  novaConfiguracaoParceiroSchema,
  operacaoCoreSchema,
  rotasCoreV1,
  statusErroCoreSchema,
} from './core-fundacao.ts'

const lancamento = {
  id: 'l-1',
  data: '2026-12-19',
  canal: 'TEF',
  tipo: 'Transferência',
  contraparte: 'Conta 2',
  valor: -1500,
  status: 'efetivado',
  conta: 'atlas',
  descricao: 'Aluguel',
}
const operacao = {
  id: 'op-1',
  tipo: 'transferencia',
  estornoDe: null,
  dataContabil: '2026-12-19',
  efetivadaEm: '2026-12-19T10:00:00-03:00',
  lancamentos: [lancamento, { ...lancamento, id: 'l-2', conta: 'boreal', valor: 1500 }],
}
const configuracao = {
  fuso: 'America/Sao_Paulo',
  banco: { codigo: '341', agenciaPadrao: '0001' },
  canais: ['web', 'app'],
  produtos: ['extrato', 'transferencias'],
  limites: { valorMaximoOperacaoCentavos: 5_000_000 },
}

describe('dinheiro em centavos (R-01)', () => {
  it('aceita só inteiros seguros', () => {
    expect(centavosSchema.safeParse(-150).success).toBe(true)
    expect(centavosSchema.safeParse(Number.MAX_SAFE_INTEGER).success).toBe(true)
    expect(centavosSchema.safeParse(Number.MAX_SAFE_INTEGER + 1).success).toBe(false)
    expect(centavosSchema.safeParse(10.5).success).toBe(false)
    expect(centavosSchema.safeParse('100').success).toBe(false)
  })
  it('positivos recusam zero e negativo', () => {
    expect(centavosPositivosSchema.safeParse(1).success).toBe(true)
    expect(centavosPositivosSchema.safeParse(0).success).toBe(false)
    expect(centavosPositivosSchema.safeParse(-1).success).toBe(false)
  })
})

describe('chave de idempotência', () => {
  it('aceita uuid e identificadores com prefixo', () => {
    expect(chaveIdempotenciaSchema.safeParse('3f2b8c1e-9a4d-4e7b-8c2a-1d5e6f7a8b9c').success).toBe(
      true,
    )
    expect(chaveIdempotenciaSchema.safeParse('pedido-1').success).toBe(true)
    expect(chaveIdempotenciaSchema.safeParse('bff:web:abc_1.2').success).toBe(true)
  })
  it('recusa vazia, longa e com caracteres fora da lista', () => {
    expect(chaveIdempotenciaSchema.safeParse('').success).toBe(false)
    expect(chaveIdempotenciaSchema.safeParse('a'.repeat(151)).success).toBe(false)
    expect(chaveIdempotenciaSchema.safeParse('com espaço').success).toBe(false)
    expect(chaveIdempotenciaSchema.safeParse('a/b').success).toBe(false)
  })
})

describe('erros (seção 7)', () => {
  it('o catálogo tem os 21 códigos da 7.2, mais os 2 do C-0 e os 5 do T-0a, e status só de erro', () => {
    // 21 da 7.2 + lancamento_inexistente e ativacao_pendente (item C-0 de Contas) + destino_inexistente,
    // transferencia_inexistente, nao_cancelavel, destino_invalido e muitas_consultas (item T-0a, SDD-04 7).
    // + 10 do item COB-K1 (SDD-07 7): cedente_inexistente, pagador_inexistente, grupo_inexistente,
    // grupo_existente, codigo_cedente_em_uso, vencimento_invalido, desconto_invalido,
    // cedente_inativo, serie_invalida e nosso_numero_esgotado.
    // + 15 do item PX-K0 (SDD-05 7): chave_inexistente, chave_ja_na_conta, chave_em_outra_conta,
    // chave_sem_posse_pendente, cobranca_paga, cobranca_indisponivel, chave_invalida,
    // documento_da_chave, limite_de_chaves, codigo_posse_invalido, posse_bloqueada,
    // fora_do_horario_chave, codigo_pix_invalido, modalidade_nao_aceita e dict_indisponivel.
    expect(codigoErroCoreSchema.options).toHaveLength(53)
    for (const { status } of Object.values(catalogoErrosCore)) {
      expect(statusErroCoreSchema.safeParse(status).success).toBe(true)
      expect(status).toBeGreaterThanOrEqual(400)
    }
    expect(statusErroCoreSchema.safeParse(200).success).toBe(false)
  })
  it('mantém os códigos e mensagens que o BFF já traduz', () => {
    expect(catalogoErrosCore.entrada_invalida).toEqual({
      status: 400,
      mensagem: 'Confira os dados enviados.',
    })
    expect(catalogoErrosCore.conta_inexistente.status).toBe(404)
    expect(catalogoErrosCore.chave_em_uso.status).toBe(409)
    expect(catalogoErrosCore.saldo_insuficiente.status).toBe(422)
    expect(catalogoErrosCore.erro_interno.status).toBe(500)
  })
  it('valida o corpo de erro, com detalhes opcionais', () => {
    const corpo = { erro: 'saldo_insuficiente', mensagem: 'Saldo insuficiente.', requisicao: 'r-1' }
    expect(erroCoreSchema.safeParse(corpo).success).toBe(true)
    expect(
      erroCoreSchema.safeParse({
        ...corpo,
        erro: 'entrada_invalida',
        detalhes: [{ campo: 'valorCentavos', problema: 'obrigatório' }],
      }).success,
    ).toBe(true)
    expect(erroCoreSchema.safeParse({ ...corpo, erro: 'inventado' }).success).toBe(false)
    expect(erroCoreSchema.safeParse({ ...corpo, requisicao: '' }).success).toBe(false)
  })
})

describe('operação e estorno', () => {
  it('operação tem pelo menos dois lançamentos', () => {
    expect(operacaoCoreSchema.safeParse(operacao).success).toBe(true)
    expect(operacaoCoreSchema.safeParse({ ...operacao, lancamentos: [lancamento] }).success).toBe(
      false,
    )
  })
  it('operação recusa tipo desconhecido e data sem fuso', () => {
    expect(operacaoCoreSchema.safeParse({ ...operacao, tipo: 'pix' }).success).toBe(false)
    expect(
      operacaoCoreSchema.safeParse({ ...operacao, efetivadaEm: '2026-12-19T10:00:00' }).success,
    ).toBe(false)
  })
  it('estorno é estrito: só operação e motivo', () => {
    expect(estornoCoreSchema.safeParse({ operacao: 'op-1', motivo: 'Duplicada' }).success).toBe(
      true,
    )
    expect(estornoCoreSchema.safeParse({ operacao: 'op-1' }).success).toBe(false)
    expect(
      estornoCoreSchema.safeParse({ operacao: 'op-1', motivo: 'x', executadoPor: 'eu' }).success,
    ).toBe(false)
  })
})

describe('configuração do parceiro (seção 8)', () => {
  it('aceita a configuração da v1', () => {
    expect(configuracaoParceiroSchema.safeParse(configuracao).success).toBe(true)
  })
  it('recusa fuso diferente, banco fora do padrão, sem canal e limite zero', () => {
    const invalidas = [
      { ...configuracao, fuso: 'America/Manaus' },
      { ...configuracao, banco: { codigo: '34', agenciaPadrao: '0001' } },
      { ...configuracao, canais: [] },
      { ...configuracao, produtos: ['seguros'] },
      { ...configuracao, limites: { valorMaximoOperacaoCentavos: 0 } },
      { ...configuracao, marca: 'Azul' },
    ]
    for (const dados of invalidas)
      expect(configuracaoParceiroSchema.safeParse(dados).success).toBe(false)
  })
  it('bloco cobranca: configuração antiga continua válida e ganha os padrões (COB-K1)', () => {
    const lida = configuracaoParceiroSchema.parse(configuracao)
    expect(lida.cobranca).toEqual({ diasParaProtesto: 5, baseJurosDias: 30 })
    const completa = {
      ...configuracao,
      cobranca: {
        diasParaProtesto: 10,
        valorMaximoBoletoCentavos: 500_000,
        hostLinks: 'pagar.demo',
      },
    }
    expect(configuracaoParceiroSchema.parse(completa).cobranca).toMatchObject({
      diasParaProtesto: 10,
      baseJurosDias: 30,
      valorMaximoBoletoCentavos: 500_000,
    })
    const invalidas = [
      { diasParaProtesto: 0 },
      { diasParaProtesto: 61 },
      { baseJurosDias: 360 },
      { valorMaximoBoletoCentavos: 99 },
      { valorMaximoBoletoCentavos: 10.5 },
      { inventado: true },
    ]
    for (const cobranca of invalidas)
      expect(configuracaoParceiroSchema.safeParse({ ...configuracao, cobranca }).success).toBe(
        false,
      )
  })
  it('bloco pix é opcional: configuração antiga continua válida e sem o bloco (PX-K0)', () => {
    const lida = configuracaoParceiroSchema.parse({
      ...configuracao,
      produtos: ['extrato', 'pix'],
    })
    expect(lida.pix).toBeUndefined()
    expect('pix' in lida).toBe(false)
  })
  it('bloco pix: só o ispb é obrigatório e o resto ganha os padrões do SDD-05 3.16', () => {
    const lida = configuracaoParceiroSchema.parse({ ...configuracao, pix: { ispb: '99000001' } })
    expect(lida.pix).toEqual({
      ispb: '99000001',
      maxChavesPorConta: 20,
      chaves: { horario: { inicio: '08:00', fim: '20:00' } },
      posse: { validadeMinutos: 10, tentativas: 3 },
      consultas: { porMinuto: 30, porDia: 500 },
      consultaValidadeMinutos: 15,
    })
    const completa = {
      ispb: '99000002',
      nomeInstituicao: 'Banco Fictício',
      maxChavesPorConta: 5,
      chaves: { horario: { inicio: '09:00', fim: '18:30' } },
      posse: { validadeMinutos: 5, tentativas: 2 },
      consultas: { porMinuto: 10, porDia: 100 },
      consultaValidadeMinutos: 5,
    }
    expect(configuracaoParceiroSchema.parse({ ...configuracao, pix: completa }).pix).toEqual(
      completa,
    )
  })
  it('bloco pix recusa ispb fora do formato, horário ao contrário e campo inventado', () => {
    const invalidas = [
      {},
      { ispb: '1234567' },
      { ispb: '123456789' },
      { ispb: 'abcdefgh' },
      { ispb: '99000001', maxChavesPorConta: 0 },
      { ispb: '99000001', maxChavesPorConta: 2.5 },
      { ispb: '99000001', chaves: { horario: { inicio: '20:00', fim: '08:00' } } },
      { ispb: '99000001', chaves: { horario: { inicio: '8:00', fim: '20:00' } } },
      { ispb: '99000001', chaves: { horario: { inicio: '08:00', fim: '24:00' } } },
      { ispb: '99000001', posse: { tentativas: 0 } },
      { ispb: '99000001', consultas: { porMinuto: -1 } },
      { ispb: '99000001', consultaValidadeMinutos: 0 },
      { ispb: '99000001', inventado: true },
    ]
    for (const pix of invalidas)
      expect(
        configuracaoParceiroSchema.safeParse({ ...configuracao, pix }).success,
        `${JSON.stringify(pix)}`,
      ).toBe(false)
  })
  it('nova versão traz a trava otimista e o motivo', () => {
    const nova = { versaoAtual: 0, dados: configuracao, motivo: 'Cadastro inicial' }
    expect(novaConfiguracaoParceiroSchema.safeParse(nova).success).toBe(true)
    expect(novaConfiguracaoParceiroSchema.safeParse({ ...nova, versaoAtual: -1 }).success).toBe(
      false,
    )
    expect(novaConfiguracaoParceiroSchema.safeParse({ dados: configuracao }).success).toBe(false)
  })
  it('versão gravada começa em 1', () => {
    const versao = {
      parceiro: 'demo',
      versao: 1,
      dados: configuracao,
      criadoEm: '2026-12-19T10:00:00Z',
      criadoPor: 'operador:7',
    }
    expect(configuracaoParceiroVersaoSchema.safeParse(versao).success).toBe(true)
    expect(configuracaoParceiroVersaoSchema.safeParse({ ...versao, versao: 0 }).success).toBe(false)
  })
})

describe('mudanças compatíveis em core-contas (4.3)', () => {
  it('conta: saldo continua não negativo e ganha o teto seguro', () => {
    const conta = { id: 'atlas', agencia: '0001', numero: '1', titular: 'Atlas', saldo: 0 }
    expect(contaCoreSchema.safeParse(conta).success).toBe(true)
    expect(contaCoreSchema.safeParse({ ...conta, saldo: -1 }).success).toBe(false)
    expect(
      contaCoreSchema.safeParse({ ...conta, saldo: Number.MAX_SAFE_INTEGER + 1 }).success,
    ).toBe(false)
  })
  it('lançamento de hoje continua válido; campos novos são opcionais', () => {
    expect(lancamentoCoreSchema.safeParse(lancamento).success).toBe(true)
    expect(
      lancamentoCoreSchema.safeParse({
        ...lancamento,
        operacao: 'op-1',
        saldoApos: 8500,
        dataContabil: '2026-12-19',
      }).success,
    ).toBe(true)
    expect(lancamentoCoreSchema.safeParse({ ...lancamento, valor: 1.5 }).success).toBe(false)
  })
  it('transferência aceita a chave no corpo, como hoje, ou sem ela (vem no cabeçalho)', () => {
    const transferencia = {
      origem: 'atlas',
      destino: 'boreal',
      valorCentavos: 1500,
      descricao: 'Aluguel',
      idempotencia: 'pedido-1',
    }
    expect(transferenciaCoreSchema.safeParse(transferencia).success).toBe(true)
    const { idempotencia: _chave, ...semChave } = transferencia
    expect(transferenciaCoreSchema.safeParse(semChave).success).toBe(true)
    expect(
      transferenciaCoreSchema.safeParse({ ...transferencia, idempotencia: 'com espaço' }).success,
    ).toBe(false)
    expect(transferenciaCoreSchema.safeParse({ ...transferencia, destino: 'atlas' }).success).toBe(
      false,
    )
  })
  it('comprovante de hoje continua válido e pode trazer a operação', () => {
    const transferencia = {
      origem: 'atlas',
      destino: 'boreal',
      valorCentavos: 1500,
      descricao: 'Aluguel',
      idempotencia: 'pedido-1',
    }
    expect(comprovanteCoreSchema.safeParse({ id: 'c-1', transferencia }).success).toBe(true)
    expect(comprovanteCoreSchema.safeParse({ id: 'c-1', transferencia, operacao }).success).toBe(
      true,
    )
  })
})

describe('ator', () => {
  it('aceita só vinculo:<id> e operador:<id>', () => {
    expect(atorCoreSchema.safeParse('vinculo:42').success).toBe(true)
    expect(atorCoreSchema.safeParse('operador:ana.souza').success).toBe(true)
    expect(atorCoreSchema.safeParse('cliente:42').success).toBe(false)
    expect(atorCoreSchema.safeParse('vinculo:').success).toBe(false)
  })
})

describe('registro de rotas da v1 (4.2)', () => {
  it('tem uma rota por linha da tabela 4.2, todas em /core/v1', () => {
    // 14 da tabela 4.2 + 3 de saldo e extrato (item C-0) + 9 da jornada PJ (core-empresa.ts)
    // + 7 da TEF (item T-0a, core-transferencias.ts).
    // + 13 da cobrança, onda 1 (item COB-K1, core-cobranca.ts).
    // + 7 de chaves, consulta e simulação do DICT do Pix (item PX-K0, core-pix.ts).
    expect(rotasCoreV1).toHaveLength(53)
    for (const rota of rotasCoreV1) expect(rota.caminho.startsWith('/core/v1/')).toBe(true)
  })
  it('ids e pares método + caminho são únicos', () => {
    const ids = rotasCoreV1.map((rota) => rota.id)
    const chaves = rotasCoreV1.map((rota) => `${rota.metodo} ${rota.caminho}`)
    expect(new Set(ids).size).toBe(ids.length)
    expect(new Set(chaves).size).toBe(chaves.length)
  })
  it('escrita é POST, com pedido, e devolve erro de idempotência e de autenticação', () => {
    for (const rota of rotasCoreV1) {
      expect(rota.escrita, rota.id).toBe(rota.metodo === 'POST')
      if (!rota.escrita) continue
      expect('pedido' in rota, rota.id).toBe(true)
      expect(rota.erros, rota.id).toContain('idempotencia_ausente')
      expect(rota.erros, rota.id).toContain('nao_autenticado')
    }
  })
  it('rotas /admin são de retaguarda, e só o OpenAPI dispensa X-Parceiro', () => {
    for (const rota of rotasCoreV1) {
      if (rota.caminho.startsWith('/core/v1/admin/')) expect(rota.admin, rota.id).toBe(true)
      expect(rota.parceiro, rota.id).toBe(rota.id !== 'openapi.obter')
    }
  })
  it('parâmetros de caminho batem com o schema declarado', () => {
    for (const rota of rotasCoreV1) {
      const noCaminho = [...rota.caminho.matchAll(/\{(\w+)\}/g)].map(([, nome]) => nome)
      const declarados =
        'caminhoParametros' in rota ? Object.keys(rota.caminhoParametros.shape) : []
      expect(declarados, rota.id).toEqual(noCaminho)
    }
  })
  it('erros listados existem no catálogo e não se repetem', () => {
    for (const rota of rotasCoreV1) {
      expect(new Set(rota.erros).size, rota.id).toBe(rota.erros.length)
      for (const erro of rota.erros) expect(codigoErroCoreSchema.safeParse(erro).success).toBe(true)
    }
  })
  it('status de sucesso: 201 nas escritas que criam, 200 no resto', () => {
    const status = Object.fromEntries(rotasCoreV1.map((rota) => [rota.id, rota.status]))
    expect(status['transferencias.criar']).toBe(201)
    expect(status['admin.ajustes.criar']).toBe(201)
    expect(status['admin.boletos.compensar']).toBe(200)
    expect(status['admin.semente.restaurar']).toBe(200)
  })
})
