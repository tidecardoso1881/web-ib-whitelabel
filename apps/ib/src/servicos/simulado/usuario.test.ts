import { describe, expect, it } from 'vitest'
import {
  dadosCadastraisSchema,
  dispositivosSchema,
  perfilSchema,
  segurancaSchema,
} from '@ib/contratos/usuario'
import { ErroServico } from '../http'
import { usuarioSimulado } from './usuario'

const usuario = 'usuario-demo'

describe('serviço simulado de usuário', () => {
  it('retorna o perfil com CPF mascarado', async () => {
    const perfil = perfilSchema.parse(await usuarioSimulado.perfil({ usuario }))
    expect(perfil).toMatchObject({ id: usuario, iniciais: 'MD', cpfMascarado: '***.456.789-**' })
  })

  it('retorna os dados cadastrais da empresa selecionada', async () => {
    const resposta = await usuarioSimulado.dadosCadastrais({ usuario, conta: 'nova-rota' })
    const dados = dadosCadastraisSchema.parse(resposta)
    expect(dados.empresa.nomeFantasia).toBe('Nova Rota')
    expect(dados.conta.id).toBe('nova-rota')
  })

  it('retorna o token mascarado e os acessos da conta', async () => {
    const resposta = await usuarioSimulado.seguranca({ usuario })
    const seguranca = segurancaSchema.parse(resposta)
    expect(seguranca.token).toEqual({ status: 'ativo', serieMascarada: '•••• 2612' })
    expect(seguranca.acessos).toHaveLength(10)
  })

  it('distingue o dispositivo atual dos demais', async () => {
    const resposta = await usuarioSimulado.dispositivos({ usuario })
    const dispositivos = dispositivosSchema.parse(resposta)
    expect(dispositivos.filter(({ atual }) => atual)).toHaveLength(1)
    expect(dispositivos.filter(({ atual }) => !atual)).not.toHaveLength(0)
  })

  it.each(Object.entries(usuarioSimulado))('rejeita entrada inválida em %s', async (_, metodo) => {
    const resposta = metodo({ usuario: ' ' })
    await expect(resposta).rejects.toBeInstanceOf(ErroServico)
    await expect(resposta).rejects.toMatchObject({ codigo: 'validacao' })
  })

  it('não expõe dados de um usuário ou conta desconhecidos', async () => {
    await expect(usuarioSimulado.perfil({ usuario: 'outra-pessoa' })).rejects.toMatchObject({
      codigo: 'nao-encontrado',
    })
    await expect(
      usuarioSimulado.dadosCadastrais({ usuario, conta: 'outra-conta' }),
    ).rejects.toMatchObject({ codigo: 'nao-encontrado' })
  })
})
