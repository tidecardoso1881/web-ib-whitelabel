import { Platform } from 'react-native'
import { authenticateAsync, hasHardwareAsync, isEnrolledAsync } from 'expo-local-authentication'

/**
 * `biometria`: o aparelho aprovou, pode enviar.
 * `senha`: sem biometria ou ela não valeu, o usuário confirma com senha e token.
 * `cancelado`: o sistema interrompeu o pedido (app em segundo plano, por exemplo).
 * O usuário não escolheu nada, então a tela fica como estava.
 */
export type ResultadoConfirmacao = 'biometria' | 'senha' | 'cancelado'

const interrompidos = new Set(['system_cancel', 'app_cancel'])

export async function confirmarTransacao(): Promise<ResultadoConfirmacao> {
  if (Platform.OS === 'web') return 'senha'
  try {
    if (!(await hasHardwareAsync()) || !(await isEnrolledAsync())) return 'senha'
    const r = await authenticateAsync({
      promptMessage: 'Confirme o Pix',
      cancelLabel: 'Usar senha',
      disableDeviceFallback: true,
    })
    if (r.success) return 'biometria'
    return interrompidos.has(r.error) ? 'cancelado' : 'senha'
  } catch {
    return 'senha'
  }
}
