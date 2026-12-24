import type { z } from 'zod'
import type { rotasCoreV1 } from '@ib/contratos/core-fundacao'

// Tipos do contrato da emissão tirados da própria rota. O pacote de contratos ainda não exporta
// `core-cobranca` no `package.json`, mas `rotasCoreV1` já traz as rotas da cobrança com os esquemas.

type RotaEmitir = Extract<(typeof rotasCoreV1)[number], { id: 'cobranca.boletos.emitir' }>

/** Corpo de `cobranca.boletos.emitir` (`emitirBoletosCoreSchema`). */
export type EmitirBoletosCore = z.infer<RotaEmitir['pedido']>
/** Um boleto da resposta (`boletoCoreV1Schema`). */
export type BoletoCoreV1 = z.infer<RotaEmitir['resposta']>[number]
