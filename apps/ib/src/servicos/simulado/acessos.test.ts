import { beforeEach, describe, expect, it } from 'vitest'
import type { Armazenamento } from '../http'
import { criarAcessosSimulado } from './acessos'

const conta = 'atlas'
const eu = 'usuario-demo'

function memoria(): Armazenamento {
  const mapa = new Map<string, string>()
  return {
    get: (chave) => mapa.get(chave) ?? null,
    set: (chave, valor) => (valor === null ? mapa.delete(chave) : mapa.set(chave, valor)),
  }
}

let servico = criarAcessosSimulado(memoria())
beforeEach(() => {
  servico = criarAcessosSimulado(memoria())
})

const listar = (
  extra: { busca?: string; status?: 'ativo' | 'bloqueado' | 'convite-enviado' } = {},
) => servico.listar({ conta, usuario: eu, ...extra })

describe('serviço simulado de acessos', () => {
  it('H12.2-a lista os usuários, marca quem é a própria pessoa e filtra por busca e status', async () => {
    const todos = await listar()
    expect(todos.length).toBeGreaterThanOrEqual(5)
    expect(todos.filter((u) => u.eu).map((u) => u.id)).toEqual([eu])
    expect((await listar({ busca: 'LUCIANA' })).map((u) => u.nome)).toEqual(['Luciana Prado'])
    expect((await listar({ status: 'bloqueado' })).every((u) => u.status === 'bloqueado')).toBe(
      true,
    )
  })

  it('H12.2-b cria o usuário como "Convite enviado" e valida CPF e e-mail repetido', async () => {
    const novo = await servico.criar({
      conta,
      executadoPor: eu,
      nome: 'Carlos Eduardo Nunes',
      cpf: '529.982.247-25',
      email: 'carlos.nunes@exemplo.com.br',
      perfil: 'operador',
      alcada: 12_000,
    })
    expect(novo).toMatchObject({ status: 'convite-enviado', cpfMascarado: '***.982.247-**' })
    expect((await listar()).map((u) => u.id)).toContain(novo.id)
    await expect(
      servico.criar({
        conta,
        executadoPor: eu,
        nome: 'Outra Pessoa',
        cpf: '111.111.111-11',
        email: 'outra@exemplo.com.br',
        perfil: 'consulta',
        alcada: 0,
      }),
    ).rejects.toMatchObject({ codigo: 'validacao' })
    await expect(
      servico.criar({
        conta,
        executadoPor: eu,
        nome: 'Carlos Repetido',
        cpf: '529.982.247-25',
        email: 'CARLOS.NUNES@exemplo.com.br',
        perfil: 'consulta',
        alcada: 0,
      }),
    ).rejects.toMatchObject({ codigo: 'validacao' })
  })

  it('H12.2-c edita perfil e alçada, bloqueia e desbloqueia, e tudo vai para o histórico', async () => {
    await servico.atualizar({
      conta,
      executadoPor: eu,
      id: 'usuario-luciana',
      perfil: 'aprovador',
      alcada: 40_000,
    })
    const luciana = (await listar()).find((u) => u.id === 'usuario-luciana')!
    expect(luciana).toMatchObject({ perfil: 'aprovador', alcada: 40_000 })
    await servico.bloquear({ conta, executadoPor: eu, id: 'usuario-rafael', bloquear: true })
    expect((await listar()).find((u) => u.id === 'usuario-rafael')?.status).toBe('bloqueado')
    await servico.bloquear({ conta, executadoPor: eu, id: 'usuario-rafael', bloquear: false })
    expect((await listar()).find((u) => u.id === 'usuario-rafael')?.status).toBe('ativo')
    const acoes = (await servico.historico({ conta })).slice(0, 4).map((r) => r.acao)
    expect(acoes).toEqual([
      'Desbloqueou o usuário',
      'Bloqueou o usuário',
      expect.stringMatching(/^Alterou a alçada para R\$/),
      'Alterou o perfil para Aprovador',
    ])
  })

  it('H12.2-d devolve a matriz de permissões dos quatro perfis', async () => {
    const matriz = await servico.perfis({ conta })
    expect(matriz.map((m) => m.perfil)).toEqual([
      'administrador',
      'aprovador',
      'operador',
      'consulta',
    ])
    const consulta = matriz.find((m) => m.perfil === 'consulta')!
    expect(consulta.areas.every((a) => !a.permissoes.incluir && !a.permissoes.aprovar)).toBe(true)
    const admin = matriz.find((m) => m.perfil === 'administrador')!
    expect(admin.areas.every((a) => Object.values(a.permissoes).every(Boolean))).toBe(true)
  })

  it('H12.2-e o histórico vem do mais recente para o mais antigo', async () => {
    await servico.bloquear({ conta, executadoPor: eu, id: 'usuario-luciana', bloquear: true })
    const datas = (await servico.historico({ conta })).map((r) => r.quando)
    expect(datas).toEqual([...datas].sort().reverse())
    expect((await servico.historico({ conta }))[0]).toMatchObject({
      quem: 'Marina Duarte',
      alvo: 'Luciana Prado',
    })
  })

  it('H12.2-f ninguém bloqueia a si mesmo', async () => {
    await expect(
      servico.bloquear({ conta, executadoPor: eu, id: eu, bloquear: true }),
    ).rejects.toMatchObject({ codigo: 'nao-autorizado' })
    expect((await listar()).find((u) => u.id === eu)?.status).toBe('ativo')
  })

  it('não expõe usuários de uma conta desconhecida', async () => {
    await expect(servico.listar({ conta: 'outra', usuario: eu })).rejects.toMatchObject({
      codigo: 'nao-encontrado',
    })
  })
})
