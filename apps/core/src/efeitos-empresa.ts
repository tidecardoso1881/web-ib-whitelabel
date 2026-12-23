import { randomUUID } from 'node:crypto'
import { ErroCore } from './erro.ts'
import {
  aberturaAceitaSchema,
  camposFaltantes,
  empresaSchema,
  habilitacaoSchema,
  pedidoAberturaSchema,
  pedidoContaSchema,
  PODERES_MASTER,
  vinculoMasterSchema,
  type AprovacaoAbertura,
  type Empresa,
  type LiberacaoConta,
  type NovaEmpresa,
  type NovoMaster,
  type PedidoAbertura,
  type PedidoConta,
  type VerificacaoEmpresa,
} from './empresa.ts'
import type { Cenario, Efeito } from './efeitos.ts'
import {
  buscarConta,
  configuracaoVigente,
  contaArquivoSchema,
  type ContaArquivo,
  type Estado,
} from './estado.ts'

// Regras da jornada PJ (P135), sobre o estado em memória. As duas implementações do repositório
// (arquivo e Postgres) rodam estas mesmas funções, como as de `efeitos.ts`. Nenhuma delas cria conta,
// número de conta ou lançamento: o Core para antes dessa decisão.

const habilitacaoDe = (estado: Estado, parceiro: string) =>
  estado.habilitacoes.find((item) => item.parceiro === parceiro)

/** Só parceiro habilitado cadastra empresa e pede a etapa restrita. */
function exigirHabilitado(estado: Estado, parceiro: string) {
  const habilitacao = habilitacaoDe(estado, parceiro)
  const situacao = estado.parceiros.find((item) => item.id === parceiro)?.situacao
  if (!habilitacao || situacao !== 'ativo') throw new ErroCore('parceiro_indisponivel')
  return habilitacao
}

/** Empresa de outro parceiro é "não encontrada", como a conta de outro parceiro (R-11). */
function buscarEmpresa(empresas: readonly Empresa[], parceiro: string, id: string): Empresa {
  const empresa = empresas.find((item) => item.id === id && item.parceiro === parceiro)
  if (!empresa) throw new ErroCore('nao_encontrado')
  return empresa
}

export function efeitoHabilitarParceiro(
  { parceiro, contexto, estado, instante }: Cenario,
  motivo: string,
): Efeito<unknown> {
  const situacao = estado.parceiros.find((item) => item.id === parceiro)?.situacao
  if (situacao !== 'ativo') throw new ErroCore('parceiro_indisponivel')
  const existente = habilitacaoDe(estado, parceiro)
  if (existente) return { corpo: habilitacaoSchema.parse(existente) }
  const habilitacao = habilitacaoSchema.parse({
    parceiro,
    habilitadoPor: contexto.ator,
    habilitadoEm: instante.toISOString(),
    motivo,
  })
  estado.habilitacoes.push(habilitacao)
  return {
    corpo: habilitacao,
    acao: 'parceiro.habilitar',
    antes: { habilitado: false },
    depois: { habilitado: true, motivo },
  }
}

export function efeitoCadastrarEmpresa(
  { parceiro, contexto, estado, instante }: Cenario,
  nova: NovaEmpresa,
): Efeito<unknown> {
  exigirHabilitado(estado, parceiro)
  const existente = estado.empresas.find(
    (item) => item.parceiro === parceiro && item.cnpj === nova.cnpj,
  )
  if (existente) {
    // Mesmo CNPJ no parceiro: é a mesma empresa. Só completa o que faltava; nunca troca dado já gravado.
    const completados = (['responsavel', 'endereco'] as const).filter(
      (campo) => !existente[campo] && nova[campo],
    )
    for (const campo of completados) existente[campo] = nova[campo] ?? null
    return {
      corpo: empresaSchema.parse(existente),
      ...(completados.length && {
        acao: 'empresa.cadastro.completar',
        depois: { empresa: existente.id, campos: completados },
      }),
    }
  }
  const empresa = empresaSchema.parse({
    id: randomUUID(),
    parceiro,
    cnpj: nova.cnpj,
    razaoSocial: nova.razaoSocial,
    responsavel: nova.responsavel ?? null,
    endereco: nova.endereco ?? null,
    criadoPor: contexto.ator,
    criadoEm: instante.toISOString(),
  })
  estado.empresas.push(empresa)
  return {
    corpo: empresa,
    acao: 'empresa.cadastrar',
    depois: { empresa: empresa.id, validacao: empresa.validacao, faltam: camposFaltantes(empresa) },
  }
}

export function efeitoVerificarEmpresa(
  { parceiro, contexto, estado, instante }: Cenario,
  id: string,
  verificacao: VerificacaoEmpresa,
): Efeito<unknown> {
  exigirHabilitado(estado, parceiro)
  const empresa = buscarEmpresa(estado.empresas, parceiro, id)
  if (empresa.validacao === verificacao.resultado) return { corpo: empresaSchema.parse(empresa) }
  const antes = { validacao: empresa.validacao, validadoPor: empresa.validadoPor }
  empresa.validacao = verificacao.resultado
  empresa.validadoPor = contexto.ator
  empresa.validadoEm = instante.toISOString()
  empresa.validacaoMotivo = verificacao.motivo
  return {
    corpo: empresaSchema.parse(empresa),
    acao: 'empresa.verificar',
    antes,
    depois: {
      empresa: empresa.id,
      validacao: empresa.validacao,
      validadoPor: contexto.ator,
      motivo: verificacao.motivo,
    },
  }
}

/** Etapa restrita: aceita o pedido de abrir conta. Não cria conta, número nem lançamento. */
export function efeitoAbrirConta(
  { parceiro, contexto, estado, instante }: Cenario,
  id: string,
): Efeito<unknown> {
  const habilitacao = exigirHabilitado(estado, parceiro)
  const empresa = buscarEmpresa(estado.empresas, parceiro, id)
  exigirEmpresaApta(empresa)
  const jaAceita = empresa.aberturaAceitaPor !== null && empresa.aberturaAceitaEm !== null
  if (!jaAceita) {
    empresa.aberturaAceitaPor = contexto.ator
    empresa.aberturaAceitaEm = instante.toISOString()
  }
  // O pedido de abertura nasce junto da aceitação, com ID durável. Um por empresa: repetir devolve o mesmo.
  let pedido = estado.pedidosAbertura.find(
    (item) => item.parceiro === parceiro && item.empresa === empresa.id,
  )
  const pedidoNovo = !pedido
  if (!pedido) {
    pedido = pedidoAberturaSchema.parse({
      id: 'pedido-' + randomUUID(),
      parceiro,
      empresa: empresa.id,
      situacao: 'solicitado',
      solicitadoPor: empresa.aberturaAceitaPor,
      solicitadoEm: empresa.aberturaAceitaEm,
    })
    estado.pedidosAbertura.push(pedido)
  }
  const corpo = aberturaAceitaSchema.parse({
    pedido: pedido.id,
    empresa: empresa.id,
    parceiro,
    situacao: 'aceita',
    habilitadoPor: habilitacao.habilitadoPor,
    habilitadoEm: habilitacao.habilitadoEm,
    validadoPor: empresa.validadoPor,
    validadoEm: empresa.validadoEm,
    aceitaPor: empresa.aberturaAceitaPor,
    aceitaEm: empresa.aberturaAceitaEm,
  })
  if (jaAceita) {
    // Empresa aceita antes do pedido existir (dado de antes da P136): só registra o pedido que faltava.
    if (!pedidoNovo) return { corpo }
    return { corpo, acao: 'pedido.registrar', depois: { empresa: empresa.id, pedido: pedido.id } }
  }
  return {
    corpo,
    acao: 'empresa.abertura.aceitar',
    depois: {
      empresa: empresa.id,
      pedido: pedido.id,
      habilitadoPor: corpo.habilitadoPor,
      validadoPor: corpo.validadoPor,
    },
  }
}

/** Cadastro completo e empresa validada: só assim o pedido avança. */
function exigirEmpresaApta(empresa: Empresa) {
  const faltam = camposFaltantes(empresa)
  if (faltam.length)
    throw new ErroCore(
      'entrada_invalida',
      faltam.map((campo) => ({ campo, problema: 'não informado' })),
    )
  if (empresa.validacao !== 'validada' || !empresa.validadoPor || !empresa.validadoEm)
    throw new ErroCore('ativacao_pendente', [PENDENCIA_EMPRESA])
}

const PENDENCIA_EMPRESA = { campo: 'empresa', problema: 'validação pendente' }
const PENDENCIA_MASTER = { campo: 'master', problema: 'vínculo pendente' }

/** Pedido de outro parceiro é "não encontrado", como a empresa (R-11). */
function buscarPedido(pedidos: readonly PedidoAbertura[], parceiro: string, id: string) {
  const pedido = pedidos.find((item) => item.id === id && item.parceiro === parceiro)
  if (!pedido) throw new ErroCore('nao_encontrado')
  return pedido
}

/** O pedido que originou a conta. Conta que não nasceu de pedido não recebe Master nem liberação. */
function pedidoDaConta(estado: Estado, parceiro: string, conta: string) {
  const pedido = estado.pedidosAbertura.find(
    (item) => item.parceiro === parceiro && item.conta === conta,
  )
  if (!pedido) throw new ErroCore('sem_permissao')
  return pedido
}

/** O pedido, a conta que nasceu dele e o Master, como o Core guarda agora. */
export function visaoDoPedido(estado: Estado, pedido: PedidoAbertura): PedidoConta {
  const conta = pedido.conta ? estado.contas.find((item) => item.id === pedido.conta) : undefined
  const master = pedido.conta
    ? estado.vinculosMaster.find((item) => item.conta === pedido.conta)
    : undefined
  return pedidoContaSchema.parse({
    pedido: pedido.id,
    parceiro: pedido.parceiro,
    empresa: pedido.empresa,
    situacao: pedido.situacao,
    solicitadoPor: pedido.solicitadoPor,
    solicitadoEm: pedido.solicitadoEm,
    aprovadoPor: pedido.aprovadoPor,
    aprovadoEm: pedido.aprovadoEm,
    conta: conta
      ? {
          id: conta.id,
          agencia: conta.agencia,
          numero: conta.numero,
          titular: conta.titular,
          situacao: conta.situacao,
        }
      : null,
    master: master
      ? {
          pessoa: master.pessoa,
          nome: master.nome,
          perfil: master.perfil,
          poderes: master.poderes,
          vinculadoPor: master.vinculadoPor,
          vinculadoEm: master.vinculadoEm,
        }
      : null,
    liberadoPor: pedido.liberadoPor,
    liberadoEm: pedido.liberadoEm,
  })
}

export function obterPedido(estado: Estado, parceiro: string, id: string) {
  return visaoDoPedido(estado, buscarPedido(estado.pedidosAbertura, parceiro, id))
}

/** Próximo número da conta na agência: sequência do parceiro mais o dígito (soma dos algarismos, módulo 10). */
export function proximoNumeroDeConta(
  contas: readonly ContaArquivo[],
  parceiro: string,
  agencia: string,
) {
  let maior = 100_000
  for (const conta of contas) {
    if (conta.parceiro !== parceiro || conta.agencia !== agencia) continue
    const achou = /^(\d{1,15})-\d$/.exec(conta.numero)
    if (achou) maior = Math.max(maior, Number(achou[1]))
  }
  const base = String(maior + 1)
  const digito = [...base].reduce((soma, algarismo) => soma + Number(algarismo), 0) % 10
  return base + '-' + digito
}

/**
 * Aprova o pedido (fluxo B): nasce a única conta PJ da empresa, em abertura, com saldo zero. Repetir a
 * aprovação (outra chave, resposta perdida) devolve a mesma conta, sem lançamento nem linha nova.
 */
export function efeitoAprovarAbertura(
  { parceiro, contexto, estado, instante }: Cenario,
  id: string,
  aprovacao: AprovacaoAbertura,
): Efeito<unknown> {
  exigirHabilitado(estado, parceiro)
  const pedido = buscarPedido(estado.pedidosAbertura, parceiro, id)
  if (pedido.conta) return { corpo: visaoDoPedido(estado, pedido) }
  const empresa = buscarEmpresa(estado.empresas, parceiro, pedido.empresa)
  exigirEmpresaApta(empresa)
  const configuracao = configuracaoVigente(estado, parceiro)
  if (!configuracao) throw new ErroCore('parceiro_indisponivel')
  const agencia = configuracao.dados.banco.agenciaPadrao
  const conta = contaArquivoSchema.parse({
    id: 'conta-' + randomUUID(),
    parceiro,
    agencia,
    numero: proximoNumeroDeConta(estado.contas, parceiro, agencia),
    titular: empresa.razaoSocial,
    saldo: 0,
    situacao: 'em_abertura',
    versao: 0,
  })
  estado.contas.push(conta)
  pedido.situacao = 'aprovado'
  pedido.aprovadoPor = contexto.ator
  pedido.aprovadoEm = instante.toISOString()
  pedido.conta = conta.id
  return {
    corpo: visaoDoPedido(estado, pedido),
    acao: 'conta.abrir',
    antes: { situacao: 'solicitado' },
    depois: {
      pedido: pedido.id,
      empresa: empresa.id,
      conta: conta.id,
      agencia: conta.agencia,
      numero: conta.numero,
      situacao: conta.situacao,
      motivo: aprovacao.motivo,
    },
  }
}

/** Vincula o Master à conta do pedido aprovado, com os poderes de Master. Uma conta, um Master por ora. */
export function efeitoVincularMaster(
  { parceiro, contexto, estado, instante }: Cenario,
  contaId: string,
  novo: NovoMaster,
): Efeito<unknown> {
  exigirHabilitado(estado, parceiro)
  const conta = buscarConta(estado, parceiro, contaId)
  const pedido = pedidoDaConta(estado, parceiro, conta.id)
  const existentes = estado.vinculosMaster.filter((item) => item.conta === conta.id)
  if (existentes.some((item) => item.pessoa === novo.pessoa))
    return { corpo: visaoDoPedido(estado, pedido) }
  // A troca de Master é só pela Sinergia, a pedido da empresa (RN-29): aqui não se troca.
  if (existentes.length) throw new ErroCore('conflito_versao')
  const vinculo = vinculoMasterSchema.parse({
    id: 'master-' + randomUUID(),
    parceiro,
    conta: conta.id,
    pessoa: novo.pessoa,
    nome: novo.nome,
    perfil: 'master',
    poderes: [...PODERES_MASTER],
    vinculadoPor: contexto.ator,
    vinculadoEm: instante.toISOString(),
  })
  estado.vinculosMaster.push(vinculo)
  return {
    corpo: visaoDoPedido(estado, pedido),
    acao: 'conta.master.vincular',
    depois: {
      pedido: pedido.id,
      conta: conta.id,
      pessoa: vinculo.pessoa,
      perfil: vinculo.perfil,
      poderes: vinculo.poderes,
    },
  }
}

/** Libera a conta: empresa validada e Master com os poderes. Só depois disso ela movimenta. */
export function efeitoLiberarConta(
  { parceiro, contexto, estado, instante }: Cenario,
  contaId: string,
  liberacao: LiberacaoConta,
): Efeito<unknown> {
  exigirHabilitado(estado, parceiro)
  const conta = buscarConta(estado, parceiro, contaId)
  const pedido = pedidoDaConta(estado, parceiro, conta.id)
  if (pedido.situacao === 'liberado') return { corpo: visaoDoPedido(estado, pedido) }
  const empresa = buscarEmpresa(estado.empresas, parceiro, pedido.empresa)
  const master = estado.vinculosMaster.find(
    (item) =>
      item.conta === conta.id && PODERES_MASTER.every((poder) => item.poderes.includes(poder)),
  )
  const pendencias = [
    ...(empresa.validacao !== 'validada' ? [PENDENCIA_EMPRESA] : []),
    ...(master ? [] : [PENDENCIA_MASTER]),
  ]
  if (!master || pendencias.length) throw new ErroCore('ativacao_pendente', pendencias)
  conta.situacao = 'ativa'
  pedido.situacao = 'liberado'
  pedido.liberadoPor = contexto.ator
  pedido.liberadoEm = instante.toISOString()
  return {
    corpo: visaoDoPedido(estado, pedido),
    acao: 'conta.liberar',
    antes: { situacao: 'em_abertura' },
    depois: {
      pedido: pedido.id,
      conta: conta.id,
      situacao: conta.situacao,
      master: master.pessoa,
      motivo: liberacao.motivo,
    },
  }
}

export function obterEmpresa(empresas: readonly Empresa[], parceiro: string, id: string) {
  return empresaSchema.parse(buscarEmpresa(empresas, parceiro, id))
}
