import {
  cadastroDaEmpresa,
  contaDoUsuario,
  dadosDoUsuario,
  dispositivosDoUsuario,
  segurancaDoUsuario,
} from '@/demo/usuario'
import {
  dadosCadastraisEntradaSchema,
  dadosCadastraisSchema,
  dispositivosSchema,
  perfilSchema,
  segurancaSchema,
  usuarioSchema,
  type UsuarioServico,
} from '../contratos/usuario'
import { ErroServico } from '../http'
import { executarSimulado } from './comum'

export function exigirUsuario(usuario: string) {
  const perfil = dadosDoUsuario(usuario)
  if (!perfil) throw new ErroServico('nao-encontrado', 'Usuário não encontrado.')
  return perfil
}

export const usuarioSimulado: UsuarioServico = {
  perfil: (entrada) =>
    executarSimulado('usuario', usuarioSchema, perfilSchema, entrada, ({ usuario }) =>
      exigirUsuario(usuario),
    ),
  dadosCadastrais: (entrada) =>
    executarSimulado(
      'usuario',
      dadosCadastraisEntradaSchema,
      dadosCadastraisSchema,
      entrada,
      ({ usuario, conta }) => {
        exigirUsuario(usuario)
        const empresa = contaDoUsuario(usuario, conta)
        if (!empresa) throw new ErroServico('nao-encontrado', 'Conta não encontrada.')
        return cadastroDaEmpresa(empresa)
      },
    ),
  seguranca: (entrada) =>
    executarSimulado('usuario', usuarioSchema, segurancaSchema, entrada, ({ usuario }) => {
      exigirUsuario(usuario)
      return segurancaDoUsuario
    }),
  dispositivos: (entrada) =>
    executarSimulado('usuario', usuarioSchema, dispositivosSchema, entrada, ({ usuario }) => {
      exigirUsuario(usuario)
      return dispositivosDoUsuario
    }),
}
