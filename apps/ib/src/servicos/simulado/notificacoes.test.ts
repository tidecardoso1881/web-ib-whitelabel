import { beforeEach, describe, expect, it, vi } from 'vitest'
import { notificacoesAlteradasSchema, paginaNotificacoesSchema } from '@ib/contratos/notificacoes'
import { ErroServico } from '../http'
import { assinar } from './assinaturas'
import { criarNotificacoesSimulado } from './notificacoes'

const usuario = 'usuario-demo'
const memoria = new Map<string, string>()
const armazenamento = {
  get: (chave: string) => memoria.get(chave) ?? null,
  set: (chave: string, valor: string) => void memoria.set(chave, valor),
}
const servico = criarNotificacoesSimulado(armazenamento)

beforeEach(() => memoria.clear())

describe('serviço simulado de notificações', () => {
  it('lista por tipo, estado de leitura e página com a contagem total de não lidas', async () => {
    const pagina = paginaNotificacoesSchema.parse(
      await servico.listar({ usuario, tipo: 'transacoes', naoLidas: true, tamanho: 1 }),
    )
    expect(pagina).toMatchObject({ total: 1, tamanho: 1, pagina: 1, naoLidas: 3 })
    expect(pagina.itens[0]).toMatchObject({ tipo: 'transacoes', lida: false, destino: 'extrato' })
    const proxima = await servico.listar({ usuario, pagina: 2, tamanho: 1 })
    expect(proxima.itens[0].id).toBe('notificacao-2')
  })

  it('marca como lidas, persiste e publica uma atualização', async () => {
    const callback = vi.fn()
    const cancelar = assinar('notificacoes', callback)
    try {
      const entrada = { usuario, ids: ['notificacao-1', 'notificacao-2'] }
      const resposta = notificacoesAlteradasSchema.parse(await servico.marcarLidas(entrada))
      expect(resposta).toEqual({ alteradas: 2, naoLidas: 1 })
      const novaInstancia = criarNotificacoesSimulado(armazenamento)
      await expect(novaInstancia.listar({ usuario, naoLidas: true })).resolves.toMatchObject({
        total: 1,
      })
      await expect(novaInstancia.marcarLidas(entrada)).resolves.toEqual({
        alteradas: 0,
        naoLidas: 1,
      })
      expect(callback).toHaveBeenCalledTimes(1)
    } finally {
      cancelar()
    }
  })

  it('remove as selecionadas ou limpa todas quando não são enviados IDs', async () => {
    const resultado = notificacoesAlteradasSchema.parse(
      await servico.limpar({ usuario, ids: ['notificacao-1'] }),
    )
    expect(resultado).toEqual({ alteradas: 1, naoLidas: 2 })
    const lista = await servico.listar({ usuario })
    expect(lista.itens.map(({ id }) => id)).not.toContain('notificacao-1')
    const limpas = notificacoesAlteradasSchema.parse(await servico.limpar({ usuario }))
    expect(limpas).toEqual({ alteradas: 5, naoLidas: 0 })
    await expect(servico.listar({ usuario })).resolves.toMatchObject({
      total: 0,
      itens: [],
      naoLidas: 0,
    })
  })

  it.each([
    ['listar', () => servico.listar({ usuario, pagina: 0 })],
    ['marcar lidas', () => servico.marcarLidas({ usuario, ids: [] })],
    ['limpar', () => servico.limpar({ usuario, ids: [' '] })],
  ])('rejeita entrada inválida em %s', async (_, executar) => {
    const resultado = executar()
    await expect(resultado).rejects.toBeInstanceOf(ErroServico)
    await expect(resultado).rejects.toMatchObject({ codigo: 'validacao' })
  })

  it('rejeita um usuário desconhecido antes de escrever os dados', async () => {
    await expect(servico.limpar({ usuario: 'outra-pessoa' })).rejects.toMatchObject({
      codigo: 'nao-encontrado',
    })
    expect(memoria.size).toBe(0)
  })
})
