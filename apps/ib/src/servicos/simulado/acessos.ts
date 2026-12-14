import { z } from 'zod'
import {
  PERFIL_LABEL,
  atualizarUsuarioSchema,
  bloquearUsuarioSchema,
  listarUsuariosSchema,
  mascararCpf,
  matrizDoPerfilSchema,
  novoUsuarioSchema,
  registroSchema,
  usuarioDaContaSchema,
  type AcessosServico,
  type MatrizDoPerfil,
  type PerfilDeAcesso,
  type RegistroDeAcesso,
} from '@ib/contratos/acessos'
import { contaSchema } from '@ib/contratos/comum'
import { ErroServico, armazenamentoSimulado, type Armazenamento } from '../http'
import { notificarMudanca } from './assinaturas'
import { executarSimulado, exigirConta } from './comum'

const dominio = 'acessos'
const usuarioSalvoSchema = usuarioDaContaSchema.omit({ eu: true })
type UsuarioSalvo = z.infer<typeof usuarioSalvoSchema>
const estadoSchema = z.object({
  v: z.literal(1),
  data: z.object({ usuarios: z.array(usuarioSalvoSchema), historico: z.array(registroSchema) }),
})
type Estado = z.infer<typeof estadoSchema>['data']

const chave = (conta: string) => `ib:${dominio}:${conta}`

const usuariosIniciais: UsuarioSalvo[] = [
  {
    id: 'usuario-demo',
    nome: 'Marina Duarte',
    email: 'marina.duarte@exemplo.com.br',
    cpfMascarado: '***.456.789-**',
    perfil: 'administrador',
    alcada: 500_000,
    status: 'ativo',
    criadoEm: '2024-03-12T13:00:00.000Z',
  },
  {
    id: 'usuario-rafael',
    nome: 'Rafael Mendes',
    email: 'rafael.mendes@exemplo.com.br',
    cpfMascarado: '***.222.333-**',
    perfil: 'aprovador',
    alcada: 150_000,
    status: 'ativo',
    criadoEm: '2024-05-02T13:00:00.000Z',
  },
  {
    id: 'usuario-luciana',
    nome: 'Luciana Prado',
    email: 'luciana.prado@exemplo.com.br',
    cpfMascarado: '***.555.666-**',
    perfil: 'operador',
    alcada: 25_000,
    status: 'ativo',
    criadoEm: '2024-08-19T13:00:00.000Z',
  },
  {
    id: 'usuario-paulo',
    nome: 'Paulo Teixeira',
    email: 'paulo.teixeira@exemplo.com.br',
    cpfMascarado: '***.777.888-**',
    perfil: 'consulta',
    alcada: 0,
    status: 'bloqueado',
    criadoEm: '2024-09-30T13:00:00.000Z',
  },
  {
    id: 'usuario-helena',
    nome: 'Helena Barros',
    email: 'helena.barros@exemplo.com.br',
    cpfMascarado: '***.999.111-**',
    perfil: 'aprovador',
    alcada: 80_000,
    status: 'convite-enviado',
    criadoEm: '2026-12-09T13:00:00.000Z',
  },
]

const historicoInicial: RegistroDeAcesso[] = [
  {
    id: 'registro-3',
    quando: '2026-12-09T13:00:00.000Z',
    quem: 'Marina Duarte',
    acao: 'Convidou o usuário',
    alvo: 'Helena Barros',
  },
  {
    id: 'registro-2',
    quando: '2026-11-20T15:30:00.000Z',
    quem: 'Marina Duarte',
    acao: 'Bloqueou o usuário',
    alvo: 'Paulo Teixeira',
  },
  {
    id: 'registro-1',
    quando: '2026-10-05T12:10:00.000Z',
    quem: 'Marina Duarte',
    acao: 'Alterou a alçada para R$ 25.000,00',
    alvo: 'Luciana Prado',
  },
]

const inicial = (): Estado => ({ usuarios: usuariosIniciais, historico: historicoInicial })

const dinheiro = (v: number) =>
  v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }).replace(/ /g, ' ')

/** Matriz fixa de permissões por perfil: só leitura na tela. */
function matrizDe(perfil: PerfilDeAcesso): MatrizDoPerfil {
  const areas = [
    'Extrato',
    'Pix',
    'Transferências e pagamentos',
    'Cobrança',
    'Aprovações',
    'Cartões',
    'Limites',
    'Gestão de acessos',
  ] as const
  return {
    perfil,
    areas: areas.map((area) => {
      const gestao = area === 'Gestão de acessos'
      const aprova = area === 'Aprovações'
      const movimenta =
        area === 'Pix' || area === 'Transferências e pagamentos' || area === 'Cobrança'
      return {
        area,
        permissoes: {
          consultar: gestao ? perfil === 'administrador' : true,
          incluir:
            perfil === 'administrador' ||
            (perfil === 'operador' && (movimenta || area === 'Cartões')),
          aprovar: perfil === 'administrador' || (perfil === 'aprovador' && (aprova || movimenta)),
          administrar: perfil === 'administrador',
        },
      }
    }),
  }
}

export function criarAcessosSimulado(adaptador?: Armazenamento): AcessosServico {
  const armazenamento = () => adaptador ?? armazenamentoSimulado()

  function ler(conta: string): Estado {
    exigirConta(conta)
    const salvo = armazenamento().get(chave(conta))
    if (salvo) {
      try {
        const estado = estadoSchema.safeParse(JSON.parse(salvo))
        if (estado.success) return estado.data.data
      } catch {
        // Um valor antigo ou corrompido volta aos dados de abertura.
      }
    }
    return inicial()
  }

  function gravar(conta: string, estado: Estado) {
    armazenamento().set(chave(conta), JSON.stringify({ v: 1, data: estado }))
    notificarMudanca(dominio)
  }

  const nomeDe = (estado: Estado, id: string) =>
    estado.usuarios.find((u) => u.id === id)?.nome ?? 'Usuário'

  const registro = (estado: Estado, executadoPor: string, acao: string, alvo: string): Estado => ({
    ...estado,
    historico: [
      {
        id: `registro-${estado.historico.length + 1}-${Date.now()}`,
        quando: new Date().toISOString(),
        quem: nomeDe(estado, executadoPor),
        acao,
        alvo,
      },
      ...estado.historico,
    ],
  })

  const comEu = (u: UsuarioSalvo, usuario: string) => ({ ...u, eu: u.id === usuario })

  function exigirUsuarioDaConta(estado: Estado, id: string) {
    const alvo = estado.usuarios.find((u) => u.id === id)
    if (!alvo) throw new ErroServico('nao-encontrado', 'Usuário não encontrado.')
    return alvo
  }

  return {
    listar: (entrada) =>
      executarSimulado(
        dominio,
        listarUsuariosSchema,
        z.array(usuarioDaContaSchema),
        entrada,
        ({ conta, usuario, busca, status }) => {
          const termo = busca?.toLowerCase()
          return ler(conta)
            .usuarios.filter(
              (u) =>
                (!status || u.status === status) &&
                (!termo ||
                  u.nome.toLowerCase().includes(termo) ||
                  u.email.toLowerCase().includes(termo)),
            )
            .map((u) => comEu(u, usuario))
        },
        adaptador,
      ),
    criar: (entrada) =>
      executarSimulado(
        dominio,
        novoUsuarioSchema,
        usuarioDaContaSchema,
        entrada,
        ({ conta, executadoPor, nome, cpf, email, perfil, alcada }) => {
          const estado = ler(conta)
          if (estado.usuarios.some((u) => u.email.toLowerCase() === email.toLowerCase())) {
            throw new ErroServico('validacao', 'Já existe um usuário com este e-mail.')
          }
          const novo: UsuarioSalvo = {
            id: `usuario-${Date.now()}`,
            nome,
            email,
            cpfMascarado: mascararCpf(cpf),
            perfil,
            alcada,
            status: 'convite-enviado',
            criadoEm: new Date().toISOString(),
          }
          gravar(
            conta,
            registro(
              { ...estado, usuarios: [...estado.usuarios, novo] },
              executadoPor,
              'Convidou o usuário',
              nome,
            ),
          )
          return comEu(novo, executadoPor)
        },
        adaptador,
      ),
    atualizar: (entrada) =>
      executarSimulado(
        dominio,
        atualizarUsuarioSchema,
        usuarioDaContaSchema,
        entrada,
        ({ conta, executadoPor, id, perfil, alcada }) => {
          const estado = ler(conta)
          const alvo = exigirUsuarioDaConta(estado, id)
          const atualizado: UsuarioSalvo = {
            ...alvo,
            perfil: perfil ?? alvo.perfil,
            alcada: alcada ?? alvo.alcada,
          }
          let proximo: Estado = {
            ...estado,
            usuarios: estado.usuarios.map((u) => (u.id === id ? atualizado : u)),
          }
          if (atualizado.perfil !== alvo.perfil) {
            proximo = registro(
              proximo,
              executadoPor,
              `Alterou o perfil para ${PERFIL_LABEL[atualizado.perfil]}`,
              alvo.nome,
            )
          }
          if (atualizado.alcada !== alvo.alcada) {
            proximo = registro(
              proximo,
              executadoPor,
              `Alterou a alçada para ${dinheiro(atualizado.alcada)}`,
              alvo.nome,
            )
          }
          gravar(conta, proximo)
          return comEu(atualizado, executadoPor)
        },
        adaptador,
      ),
    bloquear: (entrada) =>
      executarSimulado(
        dominio,
        bloquearUsuarioSchema,
        usuarioDaContaSchema,
        entrada,
        ({ conta, executadoPor, id, bloquear }) => {
          const estado = ler(conta)
          const alvo = exigirUsuarioDaConta(estado, id)
          if (bloquear && alvo.id === executadoPor) {
            throw new ErroServico('nao-autorizado', 'Você não pode bloquear a si mesmo.')
          }
          const atualizado: UsuarioSalvo = { ...alvo, status: bloquear ? 'bloqueado' : 'ativo' }
          gravar(
            conta,
            registro(
              {
                ...estado,
                usuarios: estado.usuarios.map((u) => (u.id === id ? atualizado : u)),
              },
              executadoPor,
              bloquear ? 'Bloqueou o usuário' : 'Desbloqueou o usuário',
              alvo.nome,
            ),
          )
          return comEu(atualizado, executadoPor)
        },
        adaptador,
      ),
    perfis: (entrada) =>
      executarSimulado(
        dominio,
        contaSchema,
        z.array(matrizDoPerfilSchema),
        entrada,
        ({ conta }) => {
          exigirConta(conta)
          return (['administrador', 'aprovador', 'operador', 'consulta'] as const).map(matrizDe)
        },
        adaptador,
      ),
    historico: (entrada) =>
      executarSimulado(
        dominio,
        contaSchema,
        z.array(registroSchema),
        entrada,
        ({ conta }) => ler(conta).historico,
        adaptador,
      ),
  }
}

export const acessosSimulado = criarAcessosSimulado()
