// @vitest-environment jsdom
import { createMemoryRouter } from 'react-router'
import { afterEach, describe, expect, it } from 'vitest'
import { CHAVE_CONFIG } from '@/config/recursosStore'
import type { RecursoId } from '@/config/recursos'
import { transferenciasPath } from '../comum/rotas'
import { transferenciasRoutes } from '../TransferenciasRoutes'

function bloquear(...ids: RecursoId[]) {
  localStorage.setItem(CHAVE_CONFIG, JSON.stringify({ versao: 1, bloqueados: ids }))
}

function abrirPainel() {
  return createMemoryRouter([{ path: '/banco', children: [transferenciasRoutes] }], {
    initialEntries: [transferenciasPath],
  })
}

afterEach(() => localStorage.clear())

describe('entrada de Pagar', () => {
  it('com o boleto liberado, vai para o boleto', async () => {
    const router = abrirPainel()
    await router.navigate(`${transferenciasPath}/pagar`)
    expect(router.state.location.pathname).toBe(`${transferenciasPath}/pagar/boleto`)
  })

  it('com o boleto bloqueado, vai para contas e tributos', async () => {
    bloquear('pagar.boleto')
    const router = abrirPainel()
    await router.navigate(`${transferenciasPath}/pagar`)
    expect(router.state.location.pathname).toBe(`${transferenciasPath}/pagar/convenios`)
  })

  it('com as duas abas bloqueadas, segue para o boleto (tela de recurso bloqueado)', async () => {
    bloquear('pagar.boleto', 'pagar.convenios')
    const router = abrirPainel()
    await router.navigate(`${transferenciasPath}/pagar`)
    expect(router.state.location.pathname).toBe(`${transferenciasPath}/pagar/boleto`)
  })

  it('o endereço /pagar não fica no histórico: Voltar leva ao painel, não de volta ao boleto', async () => {
    const router = abrirPainel()
    await router.navigate(`${transferenciasPath}/pagar`)
    await router.navigate(-1)
    expect(router.state.location.pathname).toBe(transferenciasPath)
  })
})
