import { beforeEach, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  plataforma: { OS: 'android' },
  hasHardwareAsync: vi.fn(),
  isEnrolledAsync: vi.fn(),
  authenticateAsync: vi.fn(),
}))
vi.mock('react-native', () => ({ Platform: mocks.plataforma }))
vi.mock('expo-local-authentication', () => ({
  hasHardwareAsync: mocks.hasHardwareAsync,
  isEnrolledAsync: mocks.isEnrolledAsync,
  authenticateAsync: mocks.authenticateAsync,
}))
import { confirmarTransacao } from './confirmacao'

beforeEach(() => {
  vi.resetAllMocks()
  mocks.plataforma.OS = 'android'
  mocks.hasHardwareAsync.mockResolvedValue(true)
  mocks.isEnrolledAsync.mockResolvedValue(true)
  mocks.authenticateAsync.mockResolvedValue({ success: true })
})

it('devolve biometria quando o aparelho aprova, sem a senha do aparelho', async () => {
  expect(await confirmarTransacao()).toBe('biometria')
  expect(mocks.authenticateAsync).toHaveBeenCalledWith({
    promptMessage: 'Confirme o Pix',
    cancelLabel: 'Usar senha',
    disableDeviceFallback: true,
  })
})
it.each(['android', 'ios'])('em %s, sem biometria cadastrada devolve senha', async (os) => {
  mocks.plataforma.OS = os
  mocks.isEnrolledAsync.mockResolvedValue(false)
  expect(await confirmarTransacao()).toBe('senha')
  expect(mocks.authenticateAsync).not.toHaveBeenCalled()
})
it('sem leitor no aparelho devolve senha', async () => {
  mocks.hasHardwareAsync.mockResolvedValue(false)
  expect(await confirmarTransacao()).toBe('senha')
  expect(mocks.authenticateAsync).not.toHaveBeenCalled()
})
it('na web devolve sempre senha, sem consultar o aparelho', async () => {
  mocks.plataforma.OS = 'web'
  expect(await confirmarTransacao()).toBe('senha')
  expect(mocks.hasHardwareAsync).not.toHaveBeenCalled()
  expect(mocks.isEnrolledAsync).not.toHaveBeenCalled()
  expect(mocks.authenticateAsync).not.toHaveBeenCalled()
})
it.each([
  'user_cancel',
  'user_fallback',
  'authentication_failed',
  'lockout',
  'not_enrolled',
  'not_available',
  'timeout',
  'unable_to_process',
  'unknown',
])('em Usar senha ou falha da biometria (%s), devolve senha', async (error) => {
  mocks.authenticateAsync.mockResolvedValue({ success: false, error })
  expect(await confirmarTransacao()).toBe('senha')
})
it.each(['system_cancel', 'app_cancel'])(
  'quando o sistema interrompe o pedido (%s), devolve cancelado',
  async (error) => {
    mocks.authenticateAsync.mockResolvedValue({ success: false, error })
    expect(await confirmarTransacao()).toBe('cancelado')
  },
)
it('se o módulo nativo lançar erro, devolve senha', async () => {
  mocks.authenticateAsync.mockRejectedValue(new Error('falha nativa'))
  expect(await confirmarTransacao()).toBe('senha')
  mocks.hasHardwareAsync.mockRejectedValue(new Error('falha nativa'))
  expect(await confirmarTransacao()).toBe('senha')
})
