import { afterEach, expect, it, vi } from 'vitest'
import { startSession, endSession } from '@/demo/session'
import { lancamentosApi } from './lancamentos'
import { contasApi } from './contas'
import { contasSimulado } from '../simulado/contas'

afterEach(() => {
  endSession()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

it('envia sessão, canais repetidos e filtros de valor zero', async () => {
  startSession('usuario-demo')
  const rede = vi
    .fn()
    .mockResolvedValue(
      Response.json({ itens: [], pagina: 1, tamanho: 20, total: 0, entradas: 0, saidas: 0 }),
    )
  vi.stubGlobal('fetch', rede)
  await lancamentosApi.listar?.({
    conta: 'atlas',
    canais: ['Pix', 'TEF'],
    min: 0,
    q: 'João & Cia',
    ate: undefined,
  })
  expect(rede).toHaveBeenCalledWith(
    '/api/contas/atlas/lancamentos?canais=Pix&canais=TEF&min=0&q=Jo%C3%A3o+%26+Cia',
    expect.objectContaining({ headers: { 'X-Sessao': 'usuario-demo' } }),
  )
})

it('usa o simulado só em 501 e preserva erros de autorização', async () => {
  startSession('usuario-demo')
  const simulado = vi.spyOn(contasSimulado, 'saldo').mockResolvedValue({ saldo: 42 })
  vi.stubGlobal(
    'fetch',
    vi
      .fn()
      .mockResolvedValueOnce(new Response(null, { status: 501 }))
      .mockResolvedValueOnce(
        Response.json({ erro: 'nao-autorizado', mensagem: 'Sem acesso.' }, { status: 403 }),
      ),
  )
  await expect(contasApi.saldo({ conta: 'atlas' })).resolves.toEqual({ saldo: 42 })
  await expect(contasApi.saldo({ conta: 'atlas' })).rejects.toMatchObject({
    codigo: 'nao-autorizado',
  })
  expect(simulado).toHaveBeenCalledTimes(1)
})

it('recusa a consulta sem sessão antes de chamar o BFF', async () => {
  endSession()
  const rede = vi.fn()
  vi.stubGlobal('fetch', rede)
  await expect(contasApi.listar()).rejects.toMatchObject({ codigo: 'nao-autorizado' })
  expect(rede).not.toHaveBeenCalled()
})
