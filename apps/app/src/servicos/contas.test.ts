import { afterEach, expect, it, vi } from 'vitest'
import { criarServicoContas } from './contas'

const fetchMock = vi.fn<typeof fetch>()
afterEach(() => {
  vi.unstubAllGlobals()
  fetchMock.mockReset()
})
function responder(dados: unknown, status = 200) {
  vi.stubGlobal('fetch', fetchMock)
  fetchMock.mockResolvedValueOnce(Response.json(dados, { status }))
}
const atlas = {
  id: 'atlas',
  agencia: '0001',
  conta: '12345-6',
  razaoSocial: 'Atlas Comércio de Alimentos Ltda',
  cnpj: '11.222.333/0001-81',
  categoria: 'Conta PJ Empresarial',
  saldo: 248930.15,
}
const novaRota = { ...atlas, id: 'nova-rota', conta: '23456-7', razaoSocial: 'Nova Rota S.A.' }

it('lista todas as contas do usuário na ordem do BFF', async () => {
  responder({ itens: [atlas, novaRota] })
  expect(await criarServicoContas('/api/').listar()).toEqual([atlas, novaRota])
  expect(fetchMock).toHaveBeenCalledExactlyOnceWith('/api/contas', {
    headers: { 'X-Sessao': 'usuario-demo' },
  })
})

it('recusa sessão inválida e resposta fora do contrato', async () => {
  const api = criarServicoContas('/api')
  responder({}, 401)
  responder({ itens: [{ ...atlas, agencia: '1' }] })
  await expect(api.listar()).rejects.toThrow('consultar')
  await expect(api.listar()).rejects.toThrow()
})

it('pede a configuração quando falta a URL do BFF', async () => {
  await expect(criarServicoContas('').listar()).rejects.toThrow('EXPO_PUBLIC_BFF_URL')
})

it('propaga a falha de rede para a opção de tentar de novo', async () => {
  vi.stubGlobal('fetch', fetchMock.mockRejectedValueOnce(new Error('offline')))
  await expect(criarServicoContas('/api').listar()).rejects.toThrow('offline')
})
