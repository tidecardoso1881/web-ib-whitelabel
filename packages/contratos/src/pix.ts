import { z } from 'zod'
import {
  contaSchema,
  filtrosPaginaSchema,
  identificadorSchema,
  paginaSchema,
  textoSchema,
} from './comum.ts'

const tipoChaveSchema = z.enum(['cnpj', 'cpf', 'email', 'celular', 'aleatoria'])
const dadosChaveSchema = z.object({
  tipo: tipoChaveSchema,
  valor: z.string().trim().min(1).max(77),
})
const tipoContaSchema = z.enum(['corrente', 'poupanca', 'pagamento'])
const bancarioSchema = z.object({
  banco: z.string().regex(/^\d{3}$/),
  agencia: z.string().regex(/^\d{4}$/),
  conta: z.string().regex(/^\d{1,12}-[\dX]$/),
  tipo: tipoContaSchema.optional(),
})
const mensagemSchema = z.string().trim().max(140).optional()
const valorPixSchema = z
  .number()
  .positive()
  .refine((valor) => {
    const centavos = Math.round(valor * 100)
    return (
      centavos > 0 && Number.isSafeInteger(centavos) && Math.abs(valor * 100 - centavos) < 0.000_001
    )
  })
const statusCobrancaSchema = z.enum(['aberta', 'paga', 'expirada'])
const statusAgendamentoSchema = z.enum(['ativo', 'cancelado'])
const idChaveSchema = contaSchema.extend({ chaveId: identificadorSchema })
const idAgendamentoSchema = contaSchema.extend({ agendamentoId: identificadorSchema })
const idTransacaoSchema = contaSchema.extend({ transacaoId: identificadorSchema })

export const pixChaveSchema = dadosChaveSchema.extend({
  id: identificadorSchema,
  criadaEm: z.iso.datetime(),
  status: z.enum(['ativa', 'portabilidade']),
})
export const listaChavesPixSchema = z.array(pixChaveSchema)
export const cadastrarChavePixSchema = contaSchema
  .extend({
    tipo: z.enum(['cnpj', 'email', 'celular', 'aleatoria']),
    valor: dadosChaveSchema.shape.valor,
    portabilidade: z.boolean().optional(),
  })
  .refine(({ tipo, portabilidade }) => tipo !== 'aleatoria' || !portabilidade, {
    path: ['portabilidade'],
  })
export const removerChavePixSchema = idChaveSchema
export const chaveRemovidaSchema = z.object({ id: identificadorSchema })

export const pixCobrancaSchema = z.object({
  id: identificadorSchema,
  valor: z.number().positive().nullable(),
  descricao: mensagemSchema,
  txid: z.string().regex(/^(?:[A-Za-z0-9]{1,25}|\*\*\*)$/),
  payload: z.string().min(1).max(512),
  criadaEm: z.iso.datetime(),
  status: statusCobrancaSchema,
})
export const listarCobrancasPixSchema = contaSchema.extend({
  ...filtrosPaginaSchema.shape,
  status: statusCobrancaSchema.optional(),
})
export const paginaCobrancasPixSchema = paginaSchema(pixCobrancaSchema)
export const cobrarPixSchema = idChaveSchema.extend({
  valor: valorPixSchema.nullable(),
  descricao: mensagemSchema,
  txid: pixCobrancaSchema.shape.txid.optional(),
})

const destinoPixSchema = z.discriminatedUnion('via', [
  z.object({ via: z.literal('chave'), chave: dadosChaveSchema }),
  z.object({
    via: z.literal('conta'),
    nome: textoSchema,
    documento: identificadorSchema,
    bancario: bancarioSchema.required({ tipo: true }),
  }),
  z.object({ via: z.literal('codigo'), payload: z.string().trim().min(1).max(512) }),
])
export const pagarPixSchema = contaSchema.extend({
  destino: destinoPixSchema,
  valor: valorPixSchema,
  descricao: mensagemSchema,
})
export const pixTransacaoSchema = z.object({
  id: identificadorSchema,
  direcao: z.enum(['enviado', 'recebido']),
  contraparte: textoSchema,
  valor: z.number().positive(),
  data: z.iso.datetime(),
  descricao: mensagemSchema,
  tipo: z.literal('devolucao').optional(),
  devolucaoDe: identificadorSchema.optional(),
  endToEndId: identificadorSchema,
  status: z.enum(['concluido', 'devolvido']),
})

const dadosAgendamentoSchema = z.object({
  contatoNome: textoSchema,
  chave: dadosChaveSchema.nullable(),
  bancario: bancarioSchema.nullable().optional(),
  documento: identificadorSchema.optional(),
  valor: valorPixSchema,
  data: z.iso.date(),
  diaDoMes: z.number().int().min(1).max(31).optional(),
  recorrencia: z.enum(['unica', 'semanal', 'mensal']),
  ate: z.iso.date().optional(),
  descricao: mensagemSchema,
})
export const pixAgendamentoSchema = dadosAgendamentoSchema.extend({
  id: identificadorSchema,
  status: statusAgendamentoSchema,
  valor: z.number().positive(),
})
export const listarAgendadosPixSchema = contaSchema.extend({
  ...filtrosPaginaSchema.shape,
  status: statusAgendamentoSchema.optional(),
})
export const paginaAgendadosPixSchema = paginaSchema(pixAgendamentoSchema)
export const agendarPixSchema = contaSchema.extend({ agendamento: dadosAgendamentoSchema })
export const atualizarAgendamentoPixSchema = idAgendamentoSchema.extend({
  alteracoes: dadosAgendamentoSchema
    .partial()
    .extend({
      ate: z.iso.date().nullable().optional(),
      descricao: mensagemSchema.nullable(),
      diaDoMes: dadosAgendamentoSchema.shape.diaDoMes.nullable(),
    })
    .refine((alteracoes) => Object.values(alteracoes).some((valor) => valor !== undefined)),
})
export const cancelarAgendamentoPixSchema = idAgendamentoSchema

export const consultarDevolucaoPixSchema = idTransacaoSchema
export const disponivelDevolucaoPixSchema = z.object({ disponivel: z.number().nonnegative() })
export const devolverPixSchema = idTransacaoSchema.extend({
  valor: valorPixSchema,
  motivo: z.string().trim().min(1).max(140),
})

export type PixChave = z.infer<typeof pixChaveSchema>
export type PixCobranca = z.infer<typeof pixCobrancaSchema>
export type PixTransacao = z.infer<typeof pixTransacaoSchema>
export type PixAgendamento = z.infer<typeof pixAgendamentoSchema>

const contatoSchema = z.object({
  id: identificadorSchema,
  nome: textoSchema,
  documento: identificadorSchema,
  chave: dadosChaveSchema.nullable(),
  bancario: bancarioSchema.nullable(),
  envios: z.number().int().nonnegative(),
})
const ladoSchema = z.object({ total: z.number(), disponivel: z.number() })
const pontoSchema = z.object({ rotulo: textoSchema, entradas: z.number(), saidas: z.number() })
const periodoSchema = z.enum(['1D', '1S', '1M', '3M', '6M', '1A'])
const totalSchema = z.object({ qtd: z.number().int(), valor: z.number() })
const recebidoHomeSchema = z.object({
  id: identificadorSchema,
  dia: z.enum(['hoje', 'ontem']),
  contraparte: textoSchema,
  valor: z.number(),
})
export const painelPixSchema = z.object({
  chaves: listaChavesPixSchema,
  contatos: z.array(contatoSchema),
  transacoes: z.array(pixTransacaoSchema),
  agendamentos: z.array(pixAgendamentoSchema),
  cobrancas: z.array(pixCobrancaSchema),
  limites: z.object({ periodo: textoSchema, faixa: textoSchema, pj: ladoSchema, pf: ladoSchema }),
  aprovacoesPendentes: z.number().int().nonnegative(),
  recebidosHome: z.array(recebidoHomeSchema),
  disponiveis: z.record(identificadorSchema, z.number().nonnegative()),
  resumo: z.object({ recebidos: totalSchema, enviados: totalSchema, agendados: totalSchema }),
  fluxos: z.record(
    periodoSchema,
    z.object({
      pontos: z.array(pontoSchema).min(2),
      entradas: z.number(),
      saidas: z.number(),
      saldo: z.number(),
    }),
  ),
})
export type PixDados = z.infer<typeof painelPixSchema>
export type PixContato = z.infer<typeof contatoSchema>
export type PixPeriodo = z.infer<typeof periodoSchema>
export type PixFluxoPonto = z.infer<typeof pontoSchema>
export type PixRecorrencia = PixAgendamento['recorrencia']

export interface PixServico {
  /** GET /contas/{conta}/pix/painel */
  painel(entrada: z.infer<typeof contaSchema>): Promise<PixDados>
  /** GET /contas/{conta}/pix/chaves */
  listarChaves(entrada: z.infer<typeof contaSchema>): Promise<PixChave[]>
  /** POST /contas/{conta}/pix/chaves */
  cadastrarChave(entrada: z.infer<typeof cadastrarChavePixSchema>): Promise<PixChave>
  /** DELETE /contas/{conta}/pix/chaves/{chaveId} */
  removerChave(
    entrada: z.infer<typeof removerChavePixSchema>,
  ): Promise<z.infer<typeof chaveRemovidaSchema>>
  /** GET /contas/{conta}/pix/cobrancas?status=&pagina=&tamanho= */
  listarCobrancas(
    entrada: z.infer<typeof listarCobrancasPixSchema>,
  ): Promise<z.infer<typeof paginaCobrancasPixSchema>>
  /** POST /contas/{conta}/pix/cobrancas */
  cobrar(entrada: z.infer<typeof cobrarPixSchema>): Promise<PixCobranca>
  /** POST /contas/{conta}/pix/pagamentos */
  pagar(entrada: z.infer<typeof pagarPixSchema>): Promise<PixTransacao>
  /** GET /contas/{conta}/pix/agendamentos?status=&pagina=&tamanho= */
  listarAgendados(
    entrada: z.infer<typeof listarAgendadosPixSchema>,
  ): Promise<z.infer<typeof paginaAgendadosPixSchema>>
  /** POST /contas/{conta}/pix/agendamentos */
  agendar(entrada: z.infer<typeof agendarPixSchema>): Promise<PixAgendamento>
  /** PATCH /contas/{conta}/pix/agendamentos/{agendamentoId} */
  atualizarAgendamento(
    entrada: z.infer<typeof atualizarAgendamentoPixSchema>,
  ): Promise<PixAgendamento>
  /** DELETE /contas/{conta}/pix/agendamentos/{agendamentoId} */
  cancelarAgendamento(
    entrada: z.infer<typeof cancelarAgendamentoPixSchema>,
  ): Promise<PixAgendamento>
  /** GET /contas/{conta}/pix/transacoes/{transacaoId}/devolucoes/disponivel */
  disponivelParaDevolucao(
    entrada: z.infer<typeof consultarDevolucaoPixSchema>,
  ): Promise<z.infer<typeof disponivelDevolucaoPixSchema>>
  /** POST /contas/{conta}/pix/transacoes/{transacaoId}/devolucoes */
  devolver(entrada: z.infer<typeof devolverPixSchema>): Promise<PixTransacao>
}

// Complementos da Home que ainda não estão no razão, limites, aprovações ou multicontas.
const linhaSchema = z.object({ rotulo: textoSchema, valor: z.number() })
const linhasSchema = z.array(linhaSchema)
const porPeriodoSchema = z.record(z.enum(['7', '15', '30']), linhasSchema)
const posicaoSchema = totalSchema.extend({ data: textoSchema })
const boletosSchema = z.array(
  z.object({
    id: identificadorSchema,
    beneficiario: textoSchema,
    vencimento: textoSchema,
    valor: z.number(),
  }),
)
export const widgetsHomeSchema = z.object({
  cobranca: z
    .object({
      periodos: z.record(
        z.enum(['7', '15', '30', 'total']),
        z.object({
          emitidas: z.number(),
          pagos: z.number(),
          vencidos: z.number(),
          aVencer: z.number(),
        }),
      ),
      indices: z.object({ liquidez: z.number(), ticketMedio: z.number(), pmrDias: z.number() }),
      inadimplencia: z.array(z.object({ rotulo: textoSchema, pct: z.number() })),
      carteira: z.object({
        anterior: posicaoSchema,
        linhas: z.array(totalSchema.extend({ rotulo: textoSchema })),
        atual: posicaoSchema,
      }),
    })
    .nullable(),
  transferencias: z.array(
    z.object({
      id: identificadorSchema,
      canal: z.enum(['Pix', 'TED', 'TEF']),
      para: textoSchema,
      valor: z.number(),
    }),
  ),
  resumoSaidas: porPeriodoSchema,
  resumoPagamentos: porPeriodoSchema,
  dda: z.object({ aVencer: boletosSchema, vencidos: boletosSchema }),
  multicontas: z.object({
    semana: z
      .array(z.object({ dia: textoSchema, entradas: z.number(), saidas: z.number() }))
      .min(2),
    proximas: porPeriodoSchema,
  }),
  pix: z.object({
    cnpj: textoSchema,
    chaves: z.array(z.object({ tipo: textoSchema, valor: textoSchema })),
    qrcodes: z.array(z.object({ id: identificadorSchema, tipo: textoSchema, valor: z.number() })),
    resumo: z.record(z.enum(['7', '15', '30', '60']), linhasSchema),
  }),
  devolviveis: z.array(identificadorSchema),
})
export interface HomeServico {
  /** GET /contas/{conta}/home/widgets */
  widgets(entrada: z.infer<typeof contaSchema>): Promise<z.infer<typeof widgetsHomeSchema>>
}
