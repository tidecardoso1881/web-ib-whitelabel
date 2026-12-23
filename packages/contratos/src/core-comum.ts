import { z } from 'zod'
import { identificadorSchema } from './comum.ts'

// Base do contrato do core (SDD-00, 4.3 e 7). Fica separada de core-fundacao.ts para que
// core-contas.ts use o dinheiro em centavos sem criar importação circular.
// Quem consome importa tudo por '@ib/contratos/core-fundacao'.

/** Dinheiro: inteiro seguro em centavos (R-01). O sinal depende do campo. */
export const centavosSchema = z.int().min(Number.MIN_SAFE_INTEGER).max(Number.MAX_SAFE_INTEGER)
export const centavosPositivosSchema = centavosSchema.positive()

/** Chave de idempotência (6.2): cabeçalho `Idempotency-Key` ou, na transferência, campo do corpo. */
export const chaveIdempotenciaSchema = z
  .string()
  .min(1)
  .max(150)
  .regex(/^[A-Za-z0-9_.:-]+$/)

export const motivoCoreSchema = z.string().min(1).max(500)

/** Catálogo de erros do core (SDD-00, 7.2): status HTTP e mensagem padrão, em português. */
export const catalogoErrosCore = {
  entrada_invalida: { status: 400, mensagem: 'Confira os dados enviados.' },
  idempotencia_ausente: { status: 400, mensagem: 'Falta a chave de idempotência.' },
  nao_autenticado: { status: 401, mensagem: 'Acesso não autorizado.' },
  sem_permissao: { status: 403, mensagem: 'Você não tem permissão para esta operação.' },
  produto_indisponivel: { status: 403, mensagem: 'Este serviço não está disponível.' },
  nao_encontrado: { status: 404, mensagem: 'Recurso não encontrado.' },
  conta_inexistente: { status: 404, mensagem: 'Conta não encontrada.' },
  operacao_inexistente: { status: 404, mensagem: 'Operação não encontrada.' },
  boleto_inexistente: { status: 404, mensagem: 'Boleto não encontrado.' },
  /** Lançamento que não existe ou não é desta conta: a resposta é a mesma (CC-H09, SDD-03). */
  lancamento_inexistente: { status: 404, mensagem: 'Lançamento não encontrado.' },
  parceiro_indisponivel: { status: 404, mensagem: 'Serviço indisponível.' },
  /** TEF (SDD-04 7; TP-1): destino que não existe, é de outro parceiro ou está em abertura. */
  destino_inexistente: {
    status: 404,
    mensagem: 'Conta de destino não encontrada. Confira a agência e a conta.',
  },
  /** Transferência de outra conta ou de outro parceiro: a resposta é a mesma (SDD-04 7). */
  transferencia_inexistente: { status: 404, mensagem: 'Transferência não encontrada.' },
  /** Cobrança, onda 1 (SDD-07 7; COB-K1): cedente, pagador e grupo que não existem na conta. */
  cedente_inexistente: { status: 404, mensagem: 'Cedente não encontrado.' },
  pagador_inexistente: { status: 404, mensagem: 'Pagador não encontrado.' },
  grupo_inexistente: { status: 404, mensagem: 'Grupo não encontrado.' },
  /** Pix, chaves e consulta (SDD-05 7; PX-K0). Chave de outra conta no `{id}` dá o mesmo 404. */
  chave_inexistente: { status: 404, mensagem: 'Chave Pix não encontrada.' },
  chave_em_uso: { status: 409, mensagem: 'Chave já usada em outra operação.' },
  chave_ja_na_conta: { status: 409, mensagem: 'Esta chave já está cadastrada na sua conta.' },
  chave_em_outra_conta: {
    status: 409,
    mensagem:
      'Esta chave está cadastrada em outra conta. Você pode pedir a portabilidade ou a reivindicação.',
  },
  chave_sem_posse_pendente: { status: 409, mensagem: 'Esta chave não espera código.' },
  cobranca_paga: { status: 409, mensagem: 'Esta cobrança já foi paga.' },
  cobranca_indisponivel: { status: 409, mensagem: 'Esta cobrança não está mais disponível.' },
  grupo_existente: { status: 409, mensagem: 'Já existe um grupo com esse nome.' },
  codigo_cedente_em_uso: { status: 409, mensagem: 'Código de cedente já usado neste parceiro.' },
  ja_estornada: { status: 409, mensagem: 'Esta operação já foi estornada.' },
  conflito_versao: { status: 409, mensagem: 'Os dados mudaram. Recarregue e tente de novo.' },
  boleto_cancelado: { status: 409, mensagem: 'Boleto cancelado.' },
  /** Agendamento já efetivado, cancelado ou que falhou (SDD-04 R4-35). */
  nao_cancelavel: { status: 409, mensagem: 'Esta transferência não pode mais ser cancelada.' },
  saldo_insuficiente: { status: 422, mensagem: 'Saldo insuficiente.' },
  saldo_invalido: { status: 422, mensagem: 'Saldo acima do limite.' },
  valor_acima_do_limite: { status: 422, mensagem: 'Valor acima do permitido.' },
  estorno_invalido: { status: 422, mensagem: 'Esta operação não pode ser estornada.' },
  conta_indisponivel: { status: 422, mensagem: 'Conta indisponível para movimentação.' },
  /** Falta validar a empresa ou vincular o Master (P-1); `detalhes` diz o quê. */
  ativacao_pendente: {
    status: 422,
    mensagem: 'A conta ainda não pode movimentar: faltam validações.',
  },
  /** Dados do destino que não conferem com o titular (SDD-04 R4-03, R4-04, R4-15). */
  destino_invalido: { status: 422, mensagem: 'Revise os dados da conta de destino.' },
  /** Emissão de boleto (SDD-07 7; CB-07, CB-08, CB-01, CB-10, CB-02). */
  vencimento_invalido: { status: 422, mensagem: 'Escolha um vencimento a partir de hoje.' },
  desconto_invalido: {
    status: 422,
    mensagem: 'Informe uma data de desconto até o vencimento.',
  },
  cedente_inativo: { status: 422, mensagem: 'Este cedente não está ativo.' },
  serie_invalida: {
    status: 422,
    mensagem: 'Confira as parcelas: cada uma precisa de um vencimento diferente.',
  },
  nosso_numero_esgotado: {
    status: 422,
    mensagem: 'Não foi possível emitir neste cedente. Fale com o banco.',
  },
  /** Pix, chaves e consulta (SDD-05 7; PX-K0). */
  chave_invalida: { status: 422, mensagem: 'Chave Pix inválida.' },
  documento_da_chave: {
    status: 422,
    mensagem: 'O CPF/CNPJ da chave precisa ser o do titular da conta.',
  },
  limite_de_chaves: { status: 422, mensagem: 'Você atingiu o limite de chaves desta conta.' },
  codigo_posse_invalido: { status: 422, mensagem: 'Código inválido ou expirado. Peça um novo.' },
  posse_bloqueada: { status: 422, mensagem: 'Código inválido ou expirado. Peça um novo.' },
  fora_do_horario_chave: {
    status: 422,
    mensagem: 'Este pedido funciona das 8h às 20h. Tente de novo nesse horário.',
  },
  codigo_pix_invalido: { status: 422, mensagem: 'Código Pix inválido.' },
  modalidade_nao_aceita: { status: 422, mensagem: 'Este tipo de Pix não é aceito aqui.' },
  /** Consulta de titular acima de 30 por vínculo por minuto (SDD-04 R4-06). */
  muitas_consultas: { status: 429, mensagem: 'Muitas consultas seguidas. Aguarde um minuto.' },
  erro_interno: { status: 500, mensagem: 'Falha ao acessar as contas.' },
  tente_novamente: { status: 503, mensagem: 'Serviço ocupado. Tente de novo em instantes.' },
  /** DICT simulado fora do ar (SDD-05 7; PX-K0). */
  dict_indisponivel: {
    status: 503,
    mensagem: 'Não foi possível consultar a chave agora. Tente de novo em instantes.',
  },
} as const satisfies Record<string, { status: number; mensagem: string }>

export type CodigoErroCore = keyof typeof catalogoErrosCore
export type StatusErroCore = (typeof catalogoErrosCore)[CodigoErroCore]['status']

export const codigoErroCoreSchema = z.enum(
  Object.keys(catalogoErrosCore) as [CodigoErroCore, ...CodigoErroCore[]],
)
export const statusErroCoreSchema = z.union(
  [...new Set(Object.values(catalogoErrosCore).map(({ status }) => status))].map((status) =>
    z.literal(status),
  ) as unknown as [z.ZodLiteral<StatusErroCore>, ...z.ZodLiteral<StatusErroCore>[]],
)

/**
 * Corpo de toda resposta de erro do core (7.1). `detalhes` só em 400 e em `422 ativacao_pendente`,
 * e nunca ecoa o valor.
 */
export const erroCoreSchema = z.object({
  erro: codigoErroCoreSchema,
  mensagem: z.string(),
  requisicao: identificadorSchema,
  detalhes: z.array(z.object({ campo: z.string(), problema: z.string() })).optional(),
})

/** O que falta para ativar (P-1): a validação da `empresa`, o `master`, ou os dois. */
export const pendenciasAtivacaoCore = ['empresa', 'master'] as const
/** `detalhes` de `422 ativacao_pendente`: um item por pendência, sem repetir. */
export const detalhesAtivacaoPendenteSchema = z
  .array(z.object({ campo: z.enum(pendenciasAtivacaoCore), problema: z.string().min(1) }))
  .min(1)
  .max(pendenciasAtivacaoCore.length)
  .refine((itens) => new Set(itens.map(({ campo }) => campo)).size === itens.length)
  .describe('Uma pendência por item: `empresa` (validação) e/ou `master`.')

export type Centavos = z.infer<typeof centavosSchema>
export type ChaveIdempotencia = z.infer<typeof chaveIdempotenciaSchema>
export type ErroCoreCorpo = z.infer<typeof erroCoreSchema>
export type PendenciaAtivacaoCore = (typeof pendenciasAtivacaoCore)[number]
export type DetalhesAtivacaoPendente = z.infer<typeof detalhesAtivacaoPendenteSchema>
