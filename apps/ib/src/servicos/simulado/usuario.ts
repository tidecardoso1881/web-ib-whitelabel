import { z } from 'zod'
import {
  cadastroDaEmpresa,
  contaDoUsuario,
  dadosDoUsuario,
  dispositivosDoUsuario,
  segurancaDoUsuario,
} from '@/demo/usuario'
import {
  CODIGO_TOKEN_RECUSADO,
  ativarTokenSchema,
  atualizarPerfilSchema,
  dadosCadastraisEntradaSchema,
  dadosCadastraisSchema,
  dispositivosSchema,
  perfilSchema,
  regrasDaSenha,
  removerDispositivoSchema,
  segurancaSchema,
  senhaTrocadaSchema,
  solicitacaoAlteracaoSchema,
  solicitacoesSchema,
  solicitarAlteracaoSchema,
  tokenSchema,
  trocarSenhaSchema,
  usuarioSchema,
  type Perfil,
  type UsuarioServico,
} from '@ib/contratos/usuario'
import { ErroServico, armazenamentoSimulado, type Armazenamento } from '../http'
import { notificarMudanca } from './assinaturas'
import { executarSimulado } from './comum'

const dominio = 'usuario'

export function exigirUsuario(usuario: string) {
  const perfil = dadosDoUsuario(usuario)
  if (!perfil) throw new ErroServico('nao-encontrado', 'Usuário não encontrado.')
  return perfil
}

/** O que a pessoa mudou em relação aos dados de abertura (guardado em `ib:usuario:<usuario>`). */
const estadoSchema = z.object({
  v: z.literal(1),
  data: z.object({
    perfil: z
      .object({ nome: z.string(), email: z.string(), celular: z.string() })
      .partial()
      .default({}),
    solicitacoes: z.record(z.string(), solicitacoesSchema).default({}),
    dispositivosRemovidos: z.array(z.string()).default([]),
    token: tokenSchema.nullable().default(null),
    senhaAlteradaEm: z.string().nullable().default(null),
  }),
})
type Estado = z.infer<typeof estadoSchema>['data']

const chave = (usuario: string) => `ib:${dominio}:${usuario}`
const vazio = (): Estado => estadoSchema.shape.data.parse({})

function lerEstado(armazenamento: Armazenamento, usuario: string): Estado {
  const salvo = armazenamento.get(chave(usuario))
  if (salvo) {
    try {
      const estado = estadoSchema.safeParse(JSON.parse(salvo))
      if (estado.success) return estado.data.data
    } catch {
      // Um valor antigo ou corrompido volta aos dados de abertura.
    }
  }
  return vazio()
}

const iniciaisDe = (nome: string) =>
  nome
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((palavra) => palavra[0].toUpperCase())
    .join('')

function perfilAtual(estado: Estado, usuario: string): Perfil {
  const base = exigirUsuario(usuario)
  const nome = estado.perfil.nome ?? base.nome
  return {
    ...base,
    nome,
    iniciais: iniciaisDe(nome),
    email: estado.perfil.email ?? base.email,
    celular: estado.perfil.celular ?? base.celular,
  }
}

const dia = (data: Date) => data.toISOString().slice(0, 10).replaceAll('-', '')

export function criarUsuarioSimulado(adaptador?: Armazenamento): UsuarioServico {
  const armazenamento = () => adaptador ?? armazenamentoSimulado()
  const ler = (usuario: string) => lerEstado(armazenamento(), usuario)

  function gravar(usuario: string, mudar: (estado: Estado) => Estado) {
    const novo = mudar(ler(usuario))
    armazenamento().set(chave(usuario), JSON.stringify({ v: 1, data: novo }))
    notificarMudanca(dominio)
    return novo
  }

  const dispositivosVisiveis = (estado: Estado) =>
    dispositivosDoUsuario.filter((d) => !estado.dispositivosRemovidos.includes(d.id))

  return {
    perfil: (entrada) =>
      executarSimulado(
        dominio,
        usuarioSchema,
        perfilSchema,
        entrada,
        ({ usuario }) => perfilAtual(ler(usuario), usuario),
        adaptador,
      ),
    dadosCadastrais: (entrada) =>
      executarSimulado(
        dominio,
        dadosCadastraisEntradaSchema,
        dadosCadastraisSchema,
        entrada,
        ({ usuario, conta }) => {
          exigirUsuario(usuario)
          const empresa = contaDoUsuario(usuario, conta)
          if (!empresa) throw new ErroServico('nao-encontrado', 'Conta não encontrada.')
          return cadastroDaEmpresa(empresa)
        },
        adaptador,
      ),
    seguranca: (entrada) =>
      executarSimulado(
        dominio,
        usuarioSchema,
        segurancaSchema,
        entrada,
        ({ usuario }) => {
          exigirUsuario(usuario)
          const token = ler(usuario).token ?? segurancaDoUsuario.token
          return { ...segurancaDoUsuario, token }
        },
        adaptador,
      ),
    dispositivos: (entrada) =>
      executarSimulado(
        dominio,
        usuarioSchema,
        dispositivosSchema,
        entrada,
        ({ usuario }) => {
          exigirUsuario(usuario)
          return dispositivosVisiveis(ler(usuario))
        },
        adaptador,
      ),
    atualizarPerfil: (entrada) =>
      executarSimulado(
        dominio,
        atualizarPerfilSchema,
        perfilSchema,
        entrada,
        ({ usuario, nome, email, celular }) => {
          exigirUsuario(usuario)
          const novo = gravar(usuario, (estado) => ({
            ...estado,
            perfil: { nome, email, celular },
          }))
          return perfilAtual(novo, usuario)
        },
        adaptador,
      ),
    solicitacoes: (entrada) =>
      executarSimulado(
        dominio,
        dadosCadastraisEntradaSchema,
        solicitacoesSchema,
        entrada,
        ({ usuario, conta }) => {
          exigirUsuario(usuario)
          const empresa = contaDoUsuario(usuario, conta)
          if (!empresa) throw new ErroServico('nao-encontrado', 'Conta não encontrada.')
          return ler(usuario).solicitacoes[empresa.id] ?? []
        },
        adaptador,
      ),
    solicitarAlteracao: (entrada) =>
      executarSimulado(
        dominio,
        solicitarAlteracaoSchema,
        solicitacaoAlteracaoSchema,
        entrada,
        ({ usuario, conta, motivo }) => {
          exigirUsuario(usuario)
          const empresa = contaDoUsuario(usuario, conta)
          if (!empresa) throw new ErroServico('nao-encontrado', 'Conta não encontrada.')
          const agora = new Date()
          let criada = null as z.infer<typeof solicitacaoAlteracaoSchema> | null
          gravar(usuario, (estado) => {
            const anteriores = estado.solicitacoes[empresa.id] ?? []
            const doDia = anteriores.filter((s) => s.protocolo.startsWith(`ALT-${dia(agora)}-`))
            criada = {
              protocolo: `ALT-${dia(agora)}-${String(doDia.length + 1).padStart(3, '0')}`,
              motivo,
              criadaEm: agora.toISOString(),
              status: 'em-analise',
            }
            return {
              ...estado,
              solicitacoes: { ...estado.solicitacoes, [empresa.id]: [criada, ...anteriores] },
            }
          })
          return criada!
        },
        adaptador,
      ),
    trocarSenha: (entrada) =>
      executarSimulado(
        dominio,
        trocarSenhaSchema,
        senhaTrocadaSchema,
        entrada,
        ({ usuario, atual, nova }) => {
          exigirUsuario(usuario)
          if (regrasDaSenha(nova, atual).some((regra) => !regra.ok)) {
            throw new ErroServico('validacao', 'A nova senha não segue as regras.')
          }
          const alteradaEm = new Date().toISOString()
          gravar(usuario, (estado) => ({ ...estado, senhaAlteradaEm: alteradaEm }))
          return { alteradaEm }
        },
        adaptador,
      ),
    removerDispositivo: (entrada) =>
      executarSimulado(
        dominio,
        removerDispositivoSchema,
        dispositivosSchema,
        entrada,
        ({ usuario, dispositivo }) => {
          exigirUsuario(usuario)
          const alvo = dispositivosDoUsuario.find((d) => d.id === dispositivo)
          if (!alvo) throw new ErroServico('nao-encontrado', 'Dispositivo não encontrado.')
          if (alvo.atual) {
            throw new ErroServico('nao-autorizado', 'Este dispositivo não pode ser removido.')
          }
          const novo = gravar(usuario, (estado) => ({
            ...estado,
            dispositivosRemovidos: [...new Set([...estado.dispositivosRemovidos, dispositivo])],
          }))
          return dispositivosVisiveis(novo)
        },
        adaptador,
      ),
    bloquearToken: (entrada) =>
      executarSimulado(
        dominio,
        usuarioSchema,
        tokenSchema,
        entrada,
        ({ usuario }) => {
          exigirUsuario(usuario)
          const atual = ler(usuario).token ?? segurancaDoUsuario.token
          const token = { ...atual, status: 'bloqueado' as const }
          gravar(usuario, (estado) => ({ ...estado, token }))
          return token
        },
        adaptador,
      ),
    ativarNovoToken: (entrada) =>
      executarSimulado(
        dominio,
        ativarTokenSchema,
        tokenSchema,
        entrada,
        ({ usuario, codigo }) => {
          exigirUsuario(usuario)
          if (codigo === CODIGO_TOKEN_RECUSADO) {
            throw new ErroServico('nao-autorizado', 'Código inválido ou expirado.')
          }
          const token = { status: 'ativo' as const, serieMascarada: `•••• ${codigo.slice(-4)}` }
          gravar(usuario, (estado) => ({ ...estado, token }))
          return token
        },
        adaptador,
      ),
  }
}

export const usuarioSimulado = criarUsuarioSimulado()
