import { UserRound, ShieldCheck, Bell, UsersRound, Building2, FileText } from 'lucide-react'

export const contaMenu = {
  perfil: { label: 'Perfil', path: '/banco/conta/perfil', Icon: UserRound },
  seguranca: { label: 'Segurança', path: '/banco/conta/seguranca', Icon: ShieldCheck },
  notificacoes: { label: 'Notificações', path: '/banco/conta/notificacoes', Icon: Bell },
  acessos: { label: 'Acessos', path: '/banco/conta/acessos', Icon: UsersRound },
  dados: { label: 'Dados', path: '/banco/conta/dados', Icon: Building2 },
  documentos: { label: 'Documentos', path: '/banco/conta/documentos', Icon: FileText },
}
