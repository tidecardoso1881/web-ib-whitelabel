import { beforeEach, describe, expect, it } from 'vitest'
import { regrasDaSenha } from '@ib/contratos/usuario'
import type { Armazenamento } from '../http'
import { criarUsuarioSimulado } from './usuario'

const usuario = 'usuario-demo'

function memoria(): Armazenamento {
  const mapa = new Map<string, string>()
  return {
    get: (chave) => mapa.get(chave) ?? null,
    set: (chave, valor) => (valor === null ? mapa.delete(chave) : mapa.set(chave, valor)),
  }
}

let servico = criarUsuarioSimulado(memoria())
beforeEach(() => {
  servico = criarUsuarioSimulado(memoria())
})

describe('edição do perfil', () => {
  it('H12.3-b guarda nome, e-mail e celular e recalcula as iniciais', async () => {
    const novo = await servico.atualizarPerfil({
      usuario,
      nome: 'Ana Beatriz Lima',
      email: 'ana.lima@exemplo.com.br',
      celular: '(21) 98888-7777',
    })
    expect(novo).toMatchObject({
      nome: 'Ana Beatriz Lima',
      iniciais: 'AB',
      celular: '(21) 98888-7777',
    })
    expect(await servico.perfil({ usuario })).toEqual(novo)
  })

  it('recusa e-mail, celular e nome inválidos', async () => {
    const base = {
      usuario,
      nome: 'Ana Lima',
      email: 'ana@exemplo.com.br',
      celular: '(21) 98888-7777',
    }
    await expect(servico.atualizarPerfil({ ...base, email: 'sem-arroba' })).rejects.toMatchObject({
      codigo: 'validacao',
    })
    await expect(
      servico.atualizarPerfil({ ...base, celular: '21988887777' }),
    ).rejects.toMatchObject({
      codigo: 'validacao',
    })
    await expect(servico.atualizarPerfil({ ...base, nome: 'Al' })).rejects.toMatchObject({
      codigo: 'validacao',
    })
  })
})

describe('solicitação de alteração cadastral', () => {
  it('H12.4-b gera protocolo ALT-AAAAMMDD-NNN em sequência e lista como em análise', async () => {
    const primeira = await servico.solicitarAlteracao({
      usuario,
      conta: 'atlas',
      motivo: 'Mudança de endereço da matriz.',
    })
    const segunda = await servico.solicitarAlteracao({
      usuario,
      conta: 'atlas',
      motivo: 'Troca do telefone comercial.',
    })
    expect(primeira.protocolo).toMatch(/^ALT-\d{8}-001$/)
    expect(segunda.protocolo).toMatch(/^ALT-\d{8}-002$/)
    const lista = await servico.solicitacoes({ usuario, conta: 'atlas' })
    expect(lista.map((s) => s.status)).toEqual(['em-analise', 'em-analise'])
    expect(await servico.solicitacoes({ usuario, conta: 'nova-rota' })).toEqual([])
  })

  it('exige um motivo com pelo menos 10 caracteres', async () => {
    await expect(
      servico.solicitarAlteracao({ usuario, conta: 'atlas', motivo: 'curto' }),
    ).rejects.toMatchObject({ codigo: 'validacao' })
  })
})

describe('segurança', () => {
  it('H12.5-a as regras da nova senha são marcadas uma a uma', () => {
    const ok = (nova: string, atual = '123456') =>
      Object.fromEntries(regrasDaSenha(nova, atual).map((r) => [r.id, r.ok]))
    expect(ok('13572468')).toEqual({
      tamanho: true,
      numerica: true,
      sequencia: true,
      repeticao: true,
      diferente: true,
    })
    expect(ok('12345678').sequencia).toBe(false)
    expect(ok('87654321').sequencia).toBe(false)
    expect(ok('11111111').repeticao).toBe(false)
    expect(ok('1357').tamanho).toBe(false)
    expect(ok('1357abcd').numerica).toBe(false)
    expect(ok('13572468', '13572468').diferente).toBe(false)
  })

  it('H12.5-b troca a senha só se a nova segue todas as regras', async () => {
    await expect(
      servico.trocarSenha({ usuario, atual: '123456', nova: '12345678' }),
    ).rejects.toMatchObject({ codigo: 'validacao' })
    const feita = await servico.trocarSenha({ usuario, atual: '123456', nova: '13572468' })
    expect(Date.parse(feita.alteradaEm)).not.toBeNaN()
  })

  it('H12.5-c remove outro dispositivo e não deixa remover o atual', async () => {
    const antes = await servico.dispositivos({ usuario })
    const outro = antes.find((d) => !d.atual)!
    const atual = antes.find((d) => d.atual)!
    await expect(
      servico.removerDispositivo({ usuario, dispositivo: atual.id }),
    ).rejects.toMatchObject({ codigo: 'nao-autorizado' })
    const depois = await servico.removerDispositivo({ usuario, dispositivo: outro.id })
    expect(depois.map((d) => d.id)).not.toContain(outro.id)
    expect((await servico.dispositivos({ usuario })).map((d) => d.id)).toEqual(
      depois.map((d) => d.id),
    )
    await expect(
      servico.removerDispositivo({ usuario, dispositivo: 'nao-existe' }),
    ).rejects.toMatchObject({ codigo: 'nao-encontrado' })
  })

  it('H12.5-d bloqueia o token e ativa um novo; o código 000000 é recusado', async () => {
    expect((await servico.seguranca({ usuario })).token.status).toBe('ativo')
    expect(await servico.bloquearToken({ usuario })).toMatchObject({ status: 'bloqueado' })
    expect((await servico.seguranca({ usuario })).token.status).toBe('bloqueado')
    await expect(servico.ativarNovoToken({ usuario, codigo: '000000' })).rejects.toMatchObject({
      codigo: 'nao-autorizado',
    })
    expect(await servico.ativarNovoToken({ usuario, codigo: '482915' })).toEqual({
      status: 'ativo',
      serieMascarada: '•••• 2915',
    })
    expect((await servico.seguranca({ usuario })).token.serieMascarada).toBe('•••• 2915')
  })
})
