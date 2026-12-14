import { Bell, FileText, Shield, User, UserCheck } from 'lucide-react'

/** Telas da área do usuário (menu do avatar e sino). Os itens do menu seguem esta ordem. */
export const contaMenu = {
  perfil: { label: 'Meu perfil', path: '/banco/conta/perfil', Icon: User },
  dados: { label: 'Dados cadastrais', path: '/banco/conta/dados', Icon: FileText },
  seguranca: { label: 'Segurança', path: '/banco/conta/seguranca', Icon: Shield },
  acessos: { label: 'Gestão de acessos', path: '/banco/conta/acessos', Icon: UserCheck },
  /** Fica no sino da barra superior, não no menu do avatar. */
  notificacoes: { label: 'Notificações', path: '/banco/conta/notificacoes', Icon: Bell },
}

export const contaMenuLista = [
  contaMenu.perfil,
  contaMenu.dados,
  contaMenu.seguranca,
  contaMenu.acessos,
]

/** Para onde cada notificação com destino leva. */
export const DESTINO_NOTIFICACAO = {
  extrato: '/banco/extrato',
  seguranca: contaMenu.seguranca.path,
  aprovacoes: '/banco/aprovacoes',
} as const
