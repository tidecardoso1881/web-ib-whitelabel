import { afterEach, expect, it, vi } from 'vitest'
import { listarContas, transferir } from './pix'
const alvo = {
  id: 'nova-rota',
  agencia: '0001',
  conta: '23456-7',
  razaoSocial: 'Nova Rota',
  cnpj: '44.555.666/0001-81',
  categoria: 'PJ',
  saldo: 100,
}
afterEach(() => {
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
})
it('consulta as contas autorizadas e envia TEF imediata com o identificador do pedido', async () => {
  vi.stubEnv('EXPO_PUBLIC_BFF_URL', '/api/')
  const enviar = vi
    .fn()
    .mockResolvedValueOnce(Response.json({ itens: [alvo] }))
    .mockResolvedValueOnce(Response.json({ tipo: 'aprovacao', id: '123' }))
    .mockResolvedValueOnce(Response.json({}, { status: 403 }))
  vi.stubGlobal('fetch', enviar)
  expect(await listarContas()).toEqual([alvo])
  const fazer = () => transferir('atlas', alvo, 1.23, '2026-12-18', 'pedido-1')
  expect(await fazer()).toEqual({ tipo: 'aprovacao', id: '123' })
  const [url, opcoes] = enviar.mock.calls[1]
  expect(url).toBe('/api/contas/atlas/transferencias')
  expect(opcoes.headers['X-Sessao']).toBe('usuario-demo')
  expect(JSON.parse(opcoes.body)).toMatchObject({
    id: 'pedido-1',
    valor: 1.23,
    canal: 'TEF',
    agendada: false,
    destinoContaId: alvo.id,
  })
  await expect(fazer()).rejects.toThrow()
})
