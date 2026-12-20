import { afterEach, describe, expect, it, vi } from 'vitest'

afterEach(() => {
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
  vi.resetModules()
})

/** Carrega os serviços do zero, como se o app tivesse sido gerado com ou sem EXPO_PUBLIC_MODO_DEMO. */
async function abrirApp(variavel?: string) {
  vi.resetModules()
  if (variavel !== undefined) vi.stubEnv('EXPO_PUBLIC_MODO_DEMO', variavel)
  else vi.stubEnv('EXPO_PUBLIC_MODO_DEMO', '')
  vi.stubEnv('EXPO_PUBLIC_BFF_URL', '/api')
  const rede = vi.fn<typeof fetch>(async () => Response.json({}, { status: 503 }))
  vi.stubGlobal('fetch', rede)
  return {
    rede,
    bff: await import('./bff'),
    demo: await import('./demo'),
    ...(await import('./cliente')),
    contas: await import('./contas'),
    pix: await import('./pix'),
  }
}

describe('com EXPO_PUBLIC_MODO_DEMO=1', () => {
  it('entra e mostra os movimentos sem chamar o BFF', async () => {
    const app = await abrirApp('1')
    expect(app.modoDemo).toBe(true)
    expect(app.cliente).toBe(app.demo.clienteDemo)
    const conta = await app.cliente.entrar()
    expect(conta.razaoSocial).toContain('Atlas')
    expect((await app.cliente.movimentos(conta.id)).length).toBeGreaterThan(100)
    expect(await app.contas.servicoContas.listar()).toHaveLength(3)
    expect(await app.pix.listarContas()).toHaveLength(3)
    expect(app.rede).not.toHaveBeenCalled()
  })

  it('o Pix de R$ 50,00 debita o saldo que a entrada e o extrato mostram', async () => {
    const app = await abrirApp('1')
    const { id, saldo } = await app.cliente.entrar()
    const enviado = await app.pix.enviarPix(id, 'Marina Duarte', 50, '2000-01-01', 'app-teste')
    expect(enviado?.saldo).toBe(Math.round((saldo - 50) * 100) / 100)
    expect((await app.cliente.entrar()).saldo).toBe(enviado?.saldo)
    expect((await app.cliente.movimentos(id)).find((l) => l.id === 'app-teste')).toMatchObject({
      id: 'app-teste',
      valor: -50,
      canal: 'Pix',
    })
    expect(app.rede).not.toHaveBeenCalled()
  })

  it('a transferência entre contas debita a origem na lista de contas', async () => {
    const app = await abrirApp('1')
    const [origem, destino] = await app.pix.listarContas()
    const resultado = await app.pix.transferir(origem.id, destino, 25.5, '2000-01-01', 'tef-teste')
    expect(resultado).toMatchObject({ tipo: 'registrada', lancamento: { valor: -25.5 } })
    const [depois] = await app.pix.listarContas()
    expect(depois.saldo).toBe(Math.round((origem.saldo - 25.5) * 100) / 100)
    expect(app.rede).not.toHaveBeenCalled()
  })
})

describe('sem a variável, ou com outro valor', () => {
  it.each([undefined, '', '0', 'true'])('continua com o BFF (%j)', async (variavel) => {
    const app = await abrirApp(variavel)
    expect(app.modoDemo).toBe(false)
    expect(app.cliente).toBe(app.bff.cliente)
    await expect(app.cliente.entrar()).rejects.toThrow('consultar')
    expect(app.rede).toHaveBeenCalledWith('/api/contas', {
      headers: { 'X-Sessao': 'usuario-demo' },
    })
  })

  it('lista as contas e envia o Pix pelo BFF, sem tocar nos dados fictícios', async () => {
    const app = await abrirApp()
    await expect(app.contas.servicoContas.listar()).rejects.toThrow('consultar')
    await expect(app.pix.listarContas()).rejects.toThrow('operação')
    expect(app.rede).toHaveBeenCalledTimes(2)
    expect(
      await app.pix.enviarPix('atlas', 'Marina Duarte', 50, '2000-01-01', 'app-teste'),
    ).toBeUndefined()
  })
})
