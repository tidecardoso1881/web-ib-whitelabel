import { cliente as clienteBff } from './bff'
import { clienteDemo } from './demo'

/**
 * O build liga o modo demonstração com `EXPO_PUBLIC_MODO_DEMO=1` (o perfil `preview` do EAS faz isso).
 * Sem a variável, o app consulta o BFF. É a única decisão: as telas só importam `cliente`.
 */
export const modoDemo = process.env.EXPO_PUBLIC_MODO_DEMO === '1'

export type Cliente = typeof clienteBff
export const cliente: Cliente = modoDemo ? clienteDemo : clienteBff
