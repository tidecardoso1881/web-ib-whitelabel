import { z } from 'zod'
import { isValidCpf } from './cpf.ts'
import { isValidCnpj } from './chavePix.ts'
import { contaSchema, dataLancamentoSchema, identificadorSchema, textoSchema } from './comum.ts'
import { favorecidoSchema } from './favorecidos.ts'
import { lancamentoSchema } from './lancamentos.ts'

export { BANCO_PROPRIO } from './bancos.ts'

export const destinoTransferenciaSchema = favorecidoSchema
  .omit({ id: true, apelido: true })
  .extend({
    documento: favorecidoSchema.shape.documento.refine(
      (documento) => isValidCpf(documento) || isValidCnpj(documento),
      'Informe um CPF ou CNPJ válido.',
    ),
  })

export type DestinoTransferencia = z.infer<typeof destinoTransferenciaSchema>

export const consultarTitularSchema = contaSchema.extend({
  agencia: favorecidoSchema.shape.agencia,
  numero: favorecidoSchema.shape.conta,
})

export const titularSchema = z.object({
  destino: destinoTransferenciaSchema,
  contaId: identificadorSchema.optional(),
})

export const confirmarTransferenciaSchema = contaSchema.extend({
  id: identificadorSchema,
  canal: z.enum(['TED', 'TEF']),
  destino: destinoTransferenciaSchema,
  destinoContaId: identificadorSchema.optional(),
  valor: z
    .number()
    .positive()
    .max(Number.MAX_SAFE_INTEGER / 100),
  data: dataLancamentoSchema,
  finalidade: textoSchema,
  agendada: z.boolean(),
})

export const resultadoTransferenciaSchema = z.discriminatedUnion('tipo', [
  z.object({ tipo: z.literal('aprovacao'), id: identificadorSchema }),
  z.object({ tipo: z.literal('registrada'), lancamento: lancamentoSchema }),
])

export type EntradaTransferencia = z.infer<typeof confirmarTransferenciaSchema>
export type ResultadoTransferencia = z.infer<typeof resultadoTransferenciaSchema>

export interface TransferenciasServico {
  /** GET /contas/{conta}/transferencias/titular?agencia=&numero= */
  consultarTitular(
    entrada: z.infer<typeof consultarTitularSchema>,
  ): Promise<z.infer<typeof titularSchema>>
  /** POST /contas/{conta}/transferencias */
  confirmar(entrada: EntradaTransferencia): Promise<ResultadoTransferencia>
}
