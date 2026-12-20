import { randomUUID } from 'node:crypto'
import { ErroCore } from './erro.ts'
import {
  aberturaAceitaSchema,
  camposFaltantes,
  empresaSchema,
  habilitacaoSchema,
  type Empresa,
  type NovaEmpresa,
  type VerificacaoEmpresa,
} from './empresa.ts'
import type { Cenario, Efeito } from './efeitos.ts'
import type { Estado } from './estado.ts'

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
  const faltam = camposFaltantes(empresa)
  if (faltam.length)
    throw new ErroCore(
      'entrada_invalida',
      faltam.map((campo) => ({ campo, problema: 'não informado' })),
    )
  if (empresa.validacao !== 'validada' || !empresa.validadoPor || !empresa.validadoEm)
    throw new ErroCore('sem_permissao')
  const jaAceita = empresa.aberturaAceitaPor !== null && empresa.aberturaAceitaEm !== null
  if (!jaAceita) {
    empresa.aberturaAceitaPor = contexto.ator
    empresa.aberturaAceitaEm = instante.toISOString()
  }
  const corpo = aberturaAceitaSchema.parse({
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
  if (jaAceita) return { corpo }
  return {
    corpo,
    acao: 'empresa.abertura.aceitar',
    depois: {
      empresa: empresa.id,
      habilitadoPor: corpo.habilitadoPor,
      validadoPor: corpo.validadoPor,
    },
  }
}

export function obterEmpresa(empresas: readonly Empresa[], parceiro: string, id: string) {
  return empresaSchema.parse(buscarEmpresa(empresas, parceiro, id))
}
