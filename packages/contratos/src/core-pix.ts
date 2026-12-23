import { z } from 'zod'
import { identificadorSchema, textoSchema } from './comum.ts'
import { centavosPositivosSchema, centavosSchema } from './core-comum.ts'
import type { RotaCore } from './core-fundacao.ts'
import { chaveRemovidaSchema } from './pix.ts'

// Contrato do Pix do core: chaves, posse, consulta de chave e leitura de BR Code, e a simulação do
// DICT. Item PX-K0 do mapa `gestao-projeto/arquitetura/core-mapa-aderencia-pix.md` (seções 2.1 e
// 2.2); SDD-05 4.2, 4.4, 4.5 e 7 (ajuste de 23/12, PX-T2). Envio, recebimento, devolução,
// agendamento, cobrança e MED são do PX-K1 e depois: não estão aqui.
//
// Regras desta fase (PP-1, PP-2, A7 do SDD-05): o ator é o Master vinculado à conta, sem
// `X-Sessao`; sem `confirmacao` (senha e token) em nenhum pedido até a T-S1; sem BFF nem uso real
// antes dela. Conta de outro Master, em abertura ou de outro parceiro dá `404 conta_inexistente`,
// sempre igual, antes de ler o corpo. Parceiro sem o produto `pix`: `403 produto_indisponivel`.
// Escrita é sempre POST (`RotaCore`): o `DELETE .../chaves/{id}` do SDD vira
// `POST .../chaves/{id}/exclusao`, e o `PUT /admin/sim/dict/chaves/{valor}` vira `POST`.
// Dinheiro: inteiros em centavos (R-01), campos com o sufixo `Centavos`.
//
// Perguntas abertas que este contrato NÃO responde (não inventar):
// - Pix 7: valor do ISPB fictício de cada parceiro. O contrato só confere o formato (8 dígitos).
// - Pix 12 (posse): como o código chega ao titular. O contrato segue o SDD-05 (D5-04): 6 dígitos,
//   10 minutos e 3 tentativas como padrão de configuração; tudo isso muda sem mudar o formato.
// - `limite` na consulta ("limite dentro do formulário"): depende do contrato de limites da T-0b,
//   ainda não publicado. Entra como campo novo da resposta, sem quebrar.
// - Pix Saque e Troco no BR Code (`modalidade_nao_aceita`): falta a fonte do campo (ver brcode.ts).
// - Portabilidade, reivindicação e verificação periódica: fora desta fase; por isso a chave só tem
//   as seis situações abaixo.

/** Número da migração das chaves (registro do orquestrador, 23/12/2026; dono: PX-A1). */
export const migracaoChavesPix = '0015_pix_chaves'

// ---------- Comum ----------
/** Tipos de chave de uma conta PJ do core: sem `cpf` (o titular é sempre empresa; RN-PIX-11). */
export const tipoChaveContaSchema = z.enum(['cnpj', 'email', 'celular', 'aleatoria'])
/** Tipos de chave de terceiros, como o DICT devolve na consulta. */
export const tipoChaveSchema = z.enum(['cpf', 'cnpj', 'email', 'celular', 'aleatoria'])
export const tipoContaPixSchema = z.enum(['corrente', 'poupanca', 'pagamento'])
const ispbSchema = z.string().regex(/^\d{8}$/)

/** Destino resolvido pela consulta. Documento, e-mail e celular saem mascarados (R5-32). */
export const destinoPixCoreSchema = z.object({
  ispb: ispbSchema,
  instituicao: textoSchema,
  agencia: z.string(),
  numero: z.string(),
  tipoConta: tipoContaPixSchema,
  nome: textoSchema,
  /** Mascarado em toda resposta; nunca inteiro. */
  documento: z.string(),
  pessoa: z.enum(['pf', 'pj']),
  /** A chave consultada, com e-mail e celular mascarados. Nulo na consulta por dados do código. */
  chave: z.object({ tipo: tipoChaveSchema, valor: z.string() }).nullable(),
})

// ---------- Chaves ----------
export const situacaoChaveCoreSchema = z.enum([
  'aguardando_posse',
  'registrando',
  'ativa',
  'excluida',
  'expirada',
  'recusada',
])
export const chavePixCoreSchema = z.object({
  id: identificadorSchema,
  tipo: tipoChaveContaSchema,
  /** Aberto: é a chave da própria conta. */
  valor: z.string(),
  situacao: situacaoChaveCoreSchema,
  /** Código do motivo, quando a chave saiu do caminho normal (`posse_expirada`, `dict_recusou`...). */
  motivoSituacao: z.string().nullable(),
  criadaEm: z.iso.datetime({ offset: true }),
  /** Só em `aguardando_posse`: até quando vale o código e quantas tentativas restam. */
  posse: z
    .object({
      expiraEm: z.iso.datetime({ offset: true }),
      tentativasRestantes: z.int().nonnegative(),
    })
    .nullable(),
})

/**
 * `POST /core/v1/contas/{conta}/pix/chaves`. Sem `confirmacao` até a T-S1 (PP-1). `valor` só pode
 * faltar na chave aleatória (o DICT gera); o formato do valor é conferido pelo servidor, que dá
 * `422 chave_invalida`, e a chave `cpf` nem entra no tipo (RN-PIX-11).
 */
export const cadastrarChaveCoreSchema = z
  .strictObject({
    tipo: tipoChaveContaSchema,
    valor: z.string().trim().min(1).max(77).optional(),
  })
  .refine(({ tipo, valor }) => tipo === 'aleatoria' || valor !== undefined)
  .describe('`valor` é obrigatório, salvo na chave aleatória.')

/** Código de posse de celular e e-mail (RN-PIX-14). Seis dígitos, como o SDD-05 propõe. */
export const posseChaveCoreSchema = z.strictObject({ codigo: z.string().regex(/^\d{6}$/) })
export const reenvioPosseCoreSchema = z.object({ expiraEm: z.iso.datetime({ offset: true }) })
const corpoVazioPixCoreSchema = z.strictObject({})

export const contaPixCaminhoCoreSchema = z.strictObject({ conta: identificadorSchema })
export const chavePixCaminhoCoreSchema = z.strictObject({
  conta: identificadorSchema,
  id: identificadorSchema,
})

// ---------- Consulta ----------
/**
 * `POST /core/v1/contas/{conta}/pix/consultas`: por chave (o tipo é detectado pelo servidor) ou
 * por BR Code (`lerBrCode`). Limite de consultas por vínculo: `pix.consultas` da configuração.
 */
export const consultarPixCoreSchema = z.discriminatedUnion('via', [
  z.strictObject({ via: z.literal('chave'), chave: z.string().trim().min(1).max(77) }),
  z.strictObject({ via: z.literal('codigo'), payload: z.string().trim().min(1).max(512) }),
])
export const consultaPixCoreSchema = z.object({
  id: identificadorSchema,
  /** Até quando o envio pode usar esta consulta (`pix.consultaValidadeMinutos`, R5-31). */
  expiraEm: z.iso.datetime({ offset: true }),
  destino: destinoPixCoreSchema,
  /** Só quando a consulta foi por BR Code. */
  codigo: z
    .object({
      tipo: z.enum(['estatico', 'dinamico']),
      txid: z.string().nullable(),
      /** Nulo: quem paga digita o valor. */
      valorCentavos: centavosPositivosSchema.nullable(),
      valorAlteravel: z.boolean(),
      vencimento: z.iso.date().nullable(),
      descricao: z.string().nullable(),
    })
    .nullable(),
  /** R$ 0,00 na v1 (PX-05). */
  tarifaPrevistaCentavos: centavosSchema.nonnegative(),
})

// ---------- Simulação do DICT (só em demo) ----------
export const comportamentoDictSchema = z.enum(['aceita', 'rejeita', 'sem_resposta', 'lenta'])
/**
 * `POST /core/v1/admin/sim/dict/chaves`: cria ou muda a chave de um banco fictício no DICT
 * simulado e o que o SPI simulado faz com um Pix para ela. A chave de uma conta do core não entra
 * por aqui: nasce pelo cadastro de verdade. Só com `CORE_AMBIENTE=demo` (R-23).
 */
export const salvarChaveDictSimuladaCoreSchema = z.strictObject({
  /** Chave normalizada. */
  valor: z.string().trim().min(1).max(77),
  tipo: tipoChaveSchema,
  ispb: ispbSchema,
  instituicao: textoSchema,
  agencia: z.string().regex(/^\d{1,4}$/),
  numero: z.string().regex(/^\d{1,20}$/),
  tipoConta: tipoContaPixSchema,
  nome: textoSchema,
  /** Só dígitos: CPF (11) ou CNPJ (14). Dado fictício. */
  documento: z.string().regex(/^(?:\d{11}|\d{14})$/),
  comportamento: comportamentoDictSchema.default('aceita'),
  /** Código usado quando `comportamento = 'rejeita'`. */
  motivoRejeicao: z.string().trim().min(1).max(10).optional(),
  ativa: z.boolean().default(true),
})
export const chaveDictSimuladaCoreSchema = salvarChaveDictSimuladaCoreSchema.extend({
  comportamento: comportamentoDictSchema,
  motivoRejeicao: z.string().nullable(),
  ativa: z.boolean(),
  atualizadaEm: z.iso.datetime({ offset: true }),
})

// ---------- Rotas ----------
const errosEscrita = ['entrada_invalida', 'idempotencia_ausente', 'nao_autenticado'] as const
const errosConta = ['conta_inexistente', 'parceiro_indisponivel', 'produto_indisponivel'] as const
const errosLeitura = ['entrada_invalida', 'nao_autenticado', ...errosConta] as const

/**
 * Rotas de chave, consulta e simulação do DICT (SDD-05 4.2 e 4.4), registradas em `rotasCoreV1`
 * por `...rotasPix`. Até o PX-BASE e o PX-A1, o servidor só as reconhece e responde
 * `404 nao_encontrado`, sem tocar saldo, estado nem trilha (PX-K0 não tem efeito).
 */
export const rotasPix = [
  {
    metodo: 'GET',
    caminho: '/core/v1/contas/{conta}/pix/chaves',
    id: 'pix.chaves.listar',
    resumo: 'Chaves Pix da conta: as vivas e as que saíram nos últimos 30 dias.',
    caminhoParametros: contaPixCaminhoCoreSchema,
    resposta: chavePixCoreSchema.array(),
    status: 200,
    escrita: false,
    admin: false,
    parceiro: true,
    erros: [...errosLeitura],
  },
  {
    metodo: 'POST',
    caminho: '/core/v1/contas/{conta}/pix/chaves',
    id: 'pix.chaves.cadastrar',
    resumo:
      'Cadastra uma chave da conta. Celular e e-mail ficam aguardando a posse; as demais seguem para o DICT.',
    caminhoParametros: contaPixCaminhoCoreSchema,
    pedido: cadastrarChaveCoreSchema,
    resposta: chavePixCoreSchema,
    status: 201,
    escrita: true,
    admin: false,
    parceiro: true,
    erros: [
      ...errosEscrita,
      ...errosConta,
      'chave_ja_na_conta',
      'chave_em_outra_conta',
      'chave_invalida',
      'documento_da_chave',
      'limite_de_chaves',
      'fora_do_horario_chave',
      'conta_indisponivel',
      'chave_em_uso',
      'tente_novamente',
    ],
  },
  {
    metodo: 'POST',
    caminho: '/core/v1/contas/{conta}/pix/chaves/{id}/posse',
    id: 'pix.chaves.posse',
    resumo: 'Confirma a posse de uma chave de celular ou e-mail com o código recebido.',
    caminhoParametros: chavePixCaminhoCoreSchema,
    pedido: posseChaveCoreSchema,
    resposta: chavePixCoreSchema,
    status: 200,
    escrita: true,
    admin: false,
    parceiro: true,
    erros: [
      ...errosEscrita,
      ...errosConta,
      'chave_inexistente',
      'chave_sem_posse_pendente',
      'codigo_posse_invalido',
      'posse_bloqueada',
      'chave_em_uso',
      'tente_novamente',
    ],
  },
  {
    metodo: 'POST',
    caminho: '/core/v1/contas/{conta}/pix/chaves/{id}/posse/reenvio',
    id: 'pix.chaves.posse.reenviar',
    resumo: 'Pede um código de posse novo. No máximo um por minuto.',
    caminhoParametros: chavePixCaminhoCoreSchema,
    pedido: corpoVazioPixCoreSchema,
    resposta: reenvioPosseCoreSchema,
    status: 200,
    escrita: true,
    admin: false,
    parceiro: true,
    erros: [
      ...errosEscrita,
      ...errosConta,
      'chave_inexistente',
      'chave_sem_posse_pendente',
      'muitas_consultas',
      'chave_em_uso',
      'tente_novamente',
    ],
  },
  {
    metodo: 'POST',
    caminho: '/core/v1/contas/{conta}/pix/chaves/{id}/exclusao',
    id: 'pix.chaves.excluir',
    resumo: 'Exclui uma chave da conta. A chave não é apagada: passa a `excluida`.',
    caminhoParametros: chavePixCaminhoCoreSchema,
    pedido: corpoVazioPixCoreSchema,
    resposta: chaveRemovidaSchema,
    status: 200,
    escrita: true,
    admin: false,
    parceiro: true,
    erros: [
      ...errosEscrita,
      ...errosConta,
      'chave_inexistente',
      'fora_do_horario_chave',
      'chave_em_uso',
      'tente_novamente',
    ],
  },
  {
    metodo: 'POST',
    caminho: '/core/v1/contas/{conta}/pix/consultas',
    id: 'pix.consultas.criar',
    resumo:
      'Consulta uma chave ou lê um BR Code antes de pagar. A consulta fica gravada e vale por pouco tempo.',
    caminhoParametros: contaPixCaminhoCoreSchema,
    pedido: consultarPixCoreSchema,
    resposta: consultaPixCoreSchema,
    status: 201,
    escrita: true,
    admin: false,
    parceiro: true,
    erros: [
      ...errosEscrita,
      ...errosConta,
      'chave_inexistente',
      'cobranca_paga',
      'cobranca_indisponivel',
      'codigo_pix_invalido',
      'modalidade_nao_aceita',
      'muitas_consultas',
      'dict_indisponivel',
      'chave_em_uso',
      'tente_novamente',
    ],
  },
  {
    metodo: 'POST',
    caminho: '/core/v1/admin/sim/dict/chaves',
    id: 'admin.sim.dict.chaves.salvar',
    resumo:
      'Cria ou muda a chave de um banco fictício no DICT simulado e o comportamento do SPI simulado. Só fora de produção.',
    pedido: salvarChaveDictSimuladaCoreSchema,
    resposta: chaveDictSimuladaCoreSchema,
    status: 200,
    escrita: true,
    admin: true,
    parceiro: true,
    somenteDemo: true,
    erros: [...errosEscrita, 'nao_encontrado', 'chave_em_uso', 'tente_novamente'],
  },
] as const satisfies readonly RotaCore[]

export type TipoChaveContaCore = z.infer<typeof tipoChaveContaSchema>
export type TipoChaveCore = z.infer<typeof tipoChaveSchema>
export type DestinoPixCore = z.infer<typeof destinoPixCoreSchema>
export type SituacaoChaveCore = z.infer<typeof situacaoChaveCoreSchema>
export type ChavePixCore = z.infer<typeof chavePixCoreSchema>
export type CadastrarChaveCore = z.infer<typeof cadastrarChaveCoreSchema>
export type PosseChaveCore = z.infer<typeof posseChaveCoreSchema>
export type ConsultarPixCore = z.infer<typeof consultarPixCoreSchema>
export type ConsultaPixCore = z.infer<typeof consultaPixCoreSchema>
export type SalvarChaveDictSimuladaCore = z.infer<typeof salvarChaveDictSimuladaCoreSchema>
export type ChaveDictSimuladaCore = z.infer<typeof chaveDictSimuladaCoreSchema>
