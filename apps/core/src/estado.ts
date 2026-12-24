import { z } from 'zod'
import { boletoCoreSchema } from '@ib/contratos/core-boletos'
import {
  contaCoreSchema,
  lancamentoCoreSchema,
  operacaoCoreSchema,
} from '@ib/contratos/core-contas'
import {
  canalCoreSchema,
  centavosSchema,
  configuracaoParceiroSchema,
  configuracaoParceiroVersaoSchema,
  type ConfiguracaoParceiro,
} from '@ib/contratos/core-fundacao'
import { estadoCobrancaSchema } from './cobranca/estado.ts'
import { ErroCore } from './erro.ts'
import {
  empresaSchema,
  habilitacaoSchema,
  pedidoAberturaSchema,
  vinculoMasterSchema,
} from './empresa.ts'
import { registroIdempotenciaSchema } from './idempotencia.ts'

// Forma do arquivo `core.json` (implementação em arquivo do repositório).
// Os campos novos têm padrão, então o arquivo de antes da F1 continua legível.

export const PARCEIRO_DEMO = 'demo'

export function configuracaoPadrao(): ConfiguracaoParceiro {
  return configuracaoParceiroSchema.parse({
    fuso: 'America/Sao_Paulo',
    banco: { codigo: '999', agenciaPadrao: '0001' },
    canais: ['web', 'app'],
    produtos: ['extrato', 'transferencias', 'pix', 'cobranca', 'cartoes', 'credito'],
    limites: { valorMaximoOperacaoCentavos: 100_000_000_000 },
  })
}

export function configuracaoInicial(parceiro = PARCEIRO_DEMO, agora = new Date()) {
  return configuracaoParceiroVersaoSchema.parse({
    parceiro,
    versao: 1,
    dados: configuracaoPadrao(),
    criadoEm: agora.toISOString(),
    criadoPor: 'sistema:semente',
  })
}

export const parceiroSchema = z.object({
  id: z.string(),
  nome: z.string().default(''),
  situacao: z.enum(['ativo', 'suspenso']).default('ativo'),
})

/** Conta de cliente (contrato) ou interna. O saldo da interna pode ser negativo. */
export const contaArquivoSchema = contaCoreSchema.extend({
  saldo: centavosSchema,
  parceiro: z.string().default(PARCEIRO_DEMO),
  situacao: z.string().default('ativa'),
  versao: z.int().nonnegative().default(0),
})

export const operacaoArquivoSchema = operacaoCoreSchema.omit({ lancamentos: true }).extend({
  parceiro: z.string(),
  modulo: z.string(),
  ator: z.string(),
  canal: canalCoreSchema.nullable().default(null),
  requisicao: z.string(),
  pedido: z.unknown().default(null),
})

export const trilhaSchema = z.object({
  seq: z.int().positive(),
  quando: z.string(),
  parceiro: z.string().nullable(),
  acao: z.string(),
  ator: z.string(),
  canal: z.string().nullable().default(null),
  requisicao: z.string(),
  motivo: z.string().nullable().default(null),
  operacao: z.string().nullable().default(null),
  antes: z.unknown().default(null),
  depois: z.unknown().default(null),
})

export const estadoSchema = z.object({
  parceiros: parceiroSchema
    .array()
    .default(() => [{ id: PARCEIRO_DEMO, nome: 'Demonstração', situacao: 'ativo' as const }]),
  configuracoes: configuracaoParceiroVersaoSchema.array().default(() => [configuracaoInicial()]),
  boletos: boletoCoreSchema.array().default([]),
  contas: contaArquivoSchema.array(),
  internas: contaArquivoSchema.array().default([]),
  operacoes: operacaoArquivoSchema.array().default([]),
  lancamentos: lancamentoCoreSchema.array(),
  idempotencia: registroIdempotenciaSchema.array().default([]),
  habilitacoes: habilitacaoSchema.array().default([]),
  empresas: empresaSchema.array().default([]),
  pedidosAbertura: pedidoAberturaSchema.array().default([]),
  vinculosMaster: vinculoMasterSchema.array().default([]),
  trilha: trilhaSchema.array().default([]),
  /** Cobrança (SDD-07). Arquivo de antes da base continua legível: o campo nasce vazio. */
  cobranca: estadoCobrancaSchema.default(() => estadoCobrancaSchema.parse({})),
})
export type Estado = z.infer<typeof estadoSchema>
export type ContaArquivo = z.infer<typeof contaArquivoSchema>
export type OperacaoArquivo = z.infer<typeof operacaoArquivoSchema>
export type LinhaTrilha = z.infer<typeof trilhaSchema>

export const finalidadesInternas = ['ajustes', 'cobranca', 'abertura'] as const
export type FinalidadeInterna = (typeof finalidadesInternas)[number]

export const idInterna = (parceiro: string, finalidade: FinalidadeInterna) =>
  'interna:' + parceiro + ':' + finalidade

export function novaInterna(parceiro: string, finalidade: FinalidadeInterna): ContaArquivo {
  return {
    id: idInterna(parceiro, finalidade),
    agencia: '0000',
    numero: finalidade,
    titular: 'Conta interna · ' + finalidade,
    saldo: 0,
    parceiro,
    situacao: 'ativa',
    versao: 0,
  }
}

/** Conta de cliente do parceiro. Conta de outro parceiro e conta interna são "inexistentes" (R-11). */
export function buscarConta(estado: Estado, parceiro: string, id: string): ContaArquivo {
  const conta = estado.contas.find((item) => item.id === id && item.parceiro === parceiro)
  if (!conta) throw new ErroCore('conta_inexistente')
  return conta
}

export function buscarInterna(estado: Estado, parceiro: string, finalidade: FinalidadeInterna) {
  const id = idInterna(parceiro, finalidade)
  const conta = estado.internas.find((item) => item.id === id && item.parceiro === parceiro)
  if (!conta) throw new Error('Conta interna ausente: ' + id)
  return conta
}

export function configuracaoVigente(estado: Estado, parceiro: string) {
  return estado.configuracoes
    .filter((item) => item.parceiro === parceiro)
    .reduce<(typeof estado.configuracoes)[number] | undefined>(
      (maior, item) => (!maior || item.versao > maior.versao ? item : maior),
      undefined,
    )
}

/**
 * Completa o que um arquivo antigo não tem: contas internas por parceiro (a de abertura recebe a
 * contrapartida dos saldos que já existem, para a soma do parceiro ser zero) e `versao` das contas.
 */
export function completar(estado: Estado): Estado {
  for (const parceiro of estado.parceiros) {
    for (const finalidade of finalidadesInternas) {
      const id = idInterna(parceiro.id, finalidade)
      if (estado.internas.some((item) => item.id === id)) continue
      const interna = novaInterna(parceiro.id, finalidade)
      if (finalidade === 'abertura') {
        interna.saldo = -estado.contas
          .filter((item) => item.parceiro === parceiro.id)
          .reduce((soma, item) => soma + item.saldo, 0)
      }
      estado.internas.push(interna)
    }
  }
  for (const conta of [...estado.contas, ...estado.internas]) {
    const quantidade = estado.lancamentos.filter((item) => item.conta === conta.id).length
    if (conta.versao < quantidade) conta.versao = quantidade
  }
  return estado
}
