import { afterEach, expect, it, vi } from 'vitest'
import { criarCliente } from './bff'
import { porDia, reais } from '../formatar'
const api = criarCliente('/api/')
const fetchMock = vi.fn<typeof fetch>()
afterEach(() => {
  vi.unstubAllGlobals()
  fetchMock.mockReset()
})
function responder(dados: unknown, status = 200) {
  vi.stubGlobal('fetch', fetchMock)
  fetchMock.mockResolvedValueOnce(Response.json(dados, { status }))
}
const conta = {
  id: 'atlas',
  agencia: '0001',
  conta: '12345-6',
  razaoSocial: 'Atlas',
  cnpj: '11.222.333/0001-81',
  categoria: 'PJ',
  saldo: 2345.67,
}
const item = {
  id: '1',
  data: '2026-12-17',
  canal: 'Pix',
  tipo: 'Pix enviado',
  contraparte: 'Sol',
  valor: -10,
  status: 'efetivado',
}
const pagina = { pagina: 1, tamanho: 5, total: 1, itens: [item], entradas: 0, saidas: 10 }
it('entra com a primeira conta autorizada e preserva os valores em reais', async () => {
  responder({ itens: [conta] })
  expect(await api.entrar()).toEqual(conta)
  expect(fetchMock).toHaveBeenCalledWith('/api/contas', { headers: { 'X-Sessao': 'usuario-demo' } })
  expect(reais(conta.saldo)).toMatch(/R\$\s2\.345,67/)
})
it('solicita só as cinco últimas no início', async () => {
  responder({ ...pagina, total: 20 })
  expect(await api.movimentos('atlas', true)).toEqual([item])
  expect(fetchMock).toHaveBeenCalledExactlyOnceWith(
    '/api/contas/atlas/lancamentos?pagina=1&tamanho=5',
    { headers: { 'X-Sessao': 'usuario-demo' } },
  )
})
it('reúne as páginas do extrato por dia sem deslocar a data', async () => {
  const outro = { ...item, id: '2', data: '2026-12-16T23:00:00-03:00' }
  responder({ ...pagina, total: 3, tamanho: 2, itens: [item, { ...item, id: '3' }] })
  responder({ ...pagina, total: 3, tamanho: 2, pagina: 2, itens: [outro] })
  const grupos = porDia(await api.movimentos('atlas'))
  expect(grupos.map((g) => [g.title, g.data.length])).toEqual([
    ['17/12/2026', 2],
    ['16/12/2026', 1],
  ])
  expect(fetchMock.mock.calls[1][0]).toContain('pagina=2')
})
it('recusa sessões inválidas, contas ausentes e respostas fora do contrato', async () => {
  responder({}, 401)
  responder({ itens: [] })
  responder({ itens: [{ ...conta, saldo: '0' }] })
  await expect(api.entrar()).rejects.toThrow('consultar')
  await expect(api.entrar()).rejects.toThrow('Nenhuma conta')
  await expect(api.entrar()).rejects.toThrow()
})
it('propaga falhas de rede para a opção de tentar de novo', async () => {
  vi.stubGlobal('fetch', fetchMock.mockRejectedValueOnce(new Error('offline')))
  await expect(api.movimentos('atlas')).rejects.toThrow('offline')
})
