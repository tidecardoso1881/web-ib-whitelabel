import { PORTAL_PREVIEW_PATH } from '@/lib/portalPreview'

/**
 * Registro dos recursos do banco que podem ficar liberados ou bloqueados na demonstração
 * comercial (P00b). Tudo continua construído e visível; o bloqueio só põe um cadeado e uma
 * tela "Disponível na versão completa" por cima da página de verdade.
 *
 * Regra do projeto: toda funcionalidade com rota própria registra o id aqui. Ninguém checa
 * lista de bloqueados fora deste registro: use `useRecurso(id)` (src/config/useRecurso.ts).
 */

export type RecursoId =
  | 'vitrine.previa-portal'
  | 'home'
  | 'extrato'
  | 'extrato.comprovante'
  | 'pix'
  | 'pix.pagar'
  | 'pix.cobrar'
  | 'pix.ler-qr'
  | 'pix.chaves'
  | 'pix.agendado'
  | 'pix.extrato'
  | 'pix.devolver'
  | 'transferencias'
  | 'transferencias.ted'
  | 'transferencias.tef'
  | 'transferencias.favorecidos'
  | 'pagar'
  | 'pagar.boleto'
  | 'pagar.convenios'
  | 'transferencias.planilha'
  | 'cobranca'
  | 'cobranca.emissao'
  | 'cobranca.gestao'
  | 'cobranca.instrucoes'
  | 'cobranca.dda'
  | 'cobranca.pagadores'
  | 'cobranca.link'
  | 'aprovacoes'
  | 'aprovacoes.exemplos'
  | 'cartoes'
  | 'cartoes.cartao'
  | 'credito'
  | 'credito.simulacao'
  | 'credito.contratacao'
  | 'credito.contratos'
  | 'limites'
  | 'tarifas'
  | 'ajuda'
  | 'multicontas'
  | 'conta'
  | 'conta.perfil'
  | 'conta.dados'
  | 'conta.seguranca'
  | 'conta.acessos'
  | 'conta.notificacoes'
  | 'tours'
  | 'tours.pix'
  | 'tours.cobranca'
  | 'tours.extrato'

export interface Recurso {
  id: RecursoId
  /** Nome que aparece na trilha, no título da tela bloqueada e na página de administração. */
  nome: string
  /** Endereço da tela ou da página que contém a ação. */
  rota: string
  /** A ação é controlada na página que a contém. */
  acao?: true
  /** Quando o pai está bloqueado, os filhos também ficam. */
  pai?: RecursoId
}

export const RECURSOS: readonly Recurso[] = [
  { id: 'vitrine.previa-portal', nome: 'Prévia do portal', rota: PORTAL_PREVIEW_PATH },
  { id: 'home', nome: 'Início', rota: '/banco' },
  { id: 'extrato', nome: 'Extrato', rota: '/banco/extrato' },
  {
    id: 'extrato.comprovante',
    nome: 'Comprovante',
    rota: '/banco/extrato/comprovante',
    pai: 'extrato',
  },
  { id: 'pix', nome: 'Pix', rota: '/banco/pix' },
  { id: 'pix.pagar', nome: 'Pagar com Pix', rota: '/banco/pix/pagar', pai: 'pix' },
  { id: 'pix.cobrar', nome: 'Cobrar com QR Code', rota: '/banco/pix/cobrar', pai: 'pix' },
  { id: 'pix.ler-qr', nome: 'Ler QR Code', rota: '/banco/pix/ler-qr', pai: 'pix' },
  { id: 'pix.chaves', nome: 'Minhas chaves', rota: '/banco/pix/chaves', pai: 'pix' },
  { id: 'pix.agendado', nome: 'Pix agendado', rota: '/banco/pix/agendado', pai: 'pix' },
  { id: 'pix.extrato', nome: 'Extrato Pix', rota: '/banco/pix/extrato', pai: 'pix' },
  { id: 'pix.devolver', nome: 'Devolver Pix', rota: '/banco/pix/devolver', pai: 'pix' },
  { id: 'transferencias', nome: 'Transferências e pagamentos', rota: '/banco/transferencias' },
  {
    id: 'transferencias.ted',
    nome: 'Transferir por TED',
    rota: '/banco/transferencias/ted',
    pai: 'transferencias',
  },
  {
    id: 'transferencias.tef',
    nome: 'Transferir por TEF',
    rota: '/banco/transferencias/tef',
    pai: 'transferencias',
  },
  {
    id: 'transferencias.favorecidos',
    nome: 'Favorecidos',
    rota: '/banco/transferencias/favorecidos',
    pai: 'transferencias',
  },
  {
    id: 'pagar',
    nome: 'Pagar boleto',
    rota: '/banco/transferencias/pagar',
    pai: 'transferencias',
  },
  {
    id: 'pagar.boleto',
    nome: 'Pagar boleto pela linha digitavel',
    rota: '/banco/transferencias/pagar/boleto',
    pai: 'pagar',
  },
  {
    id: 'pagar.convenios',
    nome: 'Pagar contas e tributos',
    rota: '/banco/transferencias/pagar/convenios',
    pai: 'pagar',
  },
  {
    id: 'transferencias.planilha',
    nome: 'Pagamento em lote',
    rota: '/banco/transferencias/planilha',
    pai: 'transferencias',
  },
  { id: 'cobranca', nome: 'Cobrança', rota: '/banco/cobranca' },
  {
    id: 'cobranca.emissao',
    nome: 'Emitir boleto',
    rota: '/banco/cobranca/emissao',
    pai: 'cobranca',
  },
  {
    id: 'cobranca.gestao',
    nome: 'Gestão de boletos',
    rota: '/banco/cobranca/gestao',
    pai: 'cobranca',
  },
  {
    id: 'cobranca.instrucoes',
    nome: 'Instruções de cobrança',
    rota: '/banco/cobranca/instrucoes',
    pai: 'cobranca',
  },
  { id: 'cobranca.dda', nome: 'DDA', rota: '/banco/cobranca/dda', pai: 'cobranca' },
  {
    id: 'cobranca.pagadores',
    nome: 'Pagadores',
    rota: '/banco/cobranca/pagadores',
    pai: 'cobranca',
  },
  {
    id: 'cobranca.link',
    nome: 'Link de pagamento',
    rota: '/banco/cobranca/link-de-pagamento',
    pai: 'cobranca',
  },
  { id: 'aprovacoes', nome: 'Aprovações', rota: '/banco/aprovacoes' },
  {
    id: 'aprovacoes.exemplos',
    nome: 'Gerar exemplos',
    rota: '/banco/aprovacoes',
    acao: true,
    pai: 'aprovacoes',
  },
  { id: 'cartoes', nome: 'Cartões', rota: '/banco/cartoes' },
  {
    id: 'cartoes.cartao',
    nome: 'Detalhe e gestão do cartão',
    rota: '/banco/cartoes/cartao',
    pai: 'cartoes',
  },
  { id: 'credito', nome: 'Crédito', rota: '/banco/credito' },
  {
    id: 'credito.simulacao',
    nome: 'Simulação de crédito',
    rota: '/banco/credito/simulacao',
    pai: 'credito',
  },
  {
    id: 'credito.contratacao',
    nome: 'Contratação de crédito',
    rota: '/banco/credito/contratacao',
    pai: 'credito',
  },
  {
    id: 'credito.contratos',
    nome: 'Contratos de crédito',
    rota: '/banco/credito/contratos',
    pai: 'credito',
  },
  { id: 'limites', nome: 'Limites', rota: '/banco/limites' },
  { id: 'tarifas', nome: 'Tarifas', rota: '/banco/tarifas' },
  { id: 'ajuda', nome: 'Ajuda', rota: '/banco/ajuda' },
  { id: 'multicontas', nome: 'Multicontas', rota: '/banco/multicontas' },
  { id: 'conta', nome: 'Minha conta', rota: '/banco/conta' },
  { id: 'conta.perfil', nome: 'Meu perfil', rota: '/banco/conta/perfil', pai: 'conta' },
  { id: 'conta.dados', nome: 'Dados cadastrais', rota: '/banco/conta/dados', pai: 'conta' },
  { id: 'conta.seguranca', nome: 'Segurança', rota: '/banco/conta/seguranca', pai: 'conta' },
  { id: 'conta.acessos', nome: 'Gestão de acessos', rota: '/banco/conta/acessos', pai: 'conta' },
  {
    id: 'conta.notificacoes',
    nome: 'Notificações',
    rota: '/banco/conta/notificacoes',
    pai: 'conta',
  },
  { id: 'tours', nome: 'Demonstração guiada', rota: '/banco/tours' },
  { id: 'tours.pix', nome: 'Tour do Pix', rota: '/banco/tours/pix', pai: 'tours' },
  { id: 'tours.cobranca', nome: 'Tour da Cobrança', rota: '/banco/tours/cobranca', pai: 'tours' },
  { id: 'tours.extrato', nome: 'Tour do Extrato', rota: '/banco/tours/extrato', pai: 'tours' },
]

export const RECURSO_IDS = RECURSOS.map((r) => r.id) as readonly RecursoId[]

export function recursoPorId(id: RecursoId): Recurso {
  return RECURSOS.find((r) => r.id === id)!
}

export function ehRecursoId(valor: unknown): valor is RecursoId {
  return typeof valor === 'string' && (RECURSO_IDS as readonly string[]).includes(valor)
}

export type PerfilId = 'completo' | 'comercial'

/**
 * Perfis: cada um lista os recursos BLOQUEADOS.
 * `completo` não bloqueia nada e é o padrão (não atrapalha a validação).
 * `comercial` é uma lista provisória: decisão do Tide.
 */
export const PERFIS = {
  completo: [],
  comercial: [
    'aprovacoes',
    'cartoes',
    'credito',
    'limites',
    'tarifas',
    'multicontas',
    'transferencias.planilha',
    'pix.agendado',
  ],
} satisfies Record<PerfilId, readonly RecursoId[]>

export const PERFIL_PADRAO: PerfilId = 'completo'

export function ehPerfilId(valor: unknown): valor is PerfilId {
  return valor === 'completo' || valor === 'comercial'
}

/** Modo administrador (página "Recursos da demonstração"): só com VITE_MODO_ADMIN=true. */
export function modoAdmin(): boolean {
  return import.meta.env.VITE_MODO_ADMIN === 'true'
}

/**
 * Recurso de um endereço do portal: o de rota mais específica que o contém.
 * "/banco/em-breve/<área>" vale como "/banco/<área>"; endereços sem recurso (admin,
 * comprovante) devolvem undefined e nunca ficam bloqueados.
 */
export function recursoDaRota(caminho: string): Recurso | undefined {
  // O React Router casa rotas sem diferenciar maiúsculas; a busca do recurso faz o mesmo.
  const limpo = caminho.split(/[?#]/)[0].toLowerCase().replace(/\/+$/, '') || '/'
  const reescrito = limpo.replace(/^\/banco\/em-breve\//, '/banco/')
  let achado: Recurso | undefined
  for (const r of RECURSOS) {
    if (r.acao) continue
    const bate =
      r.id === 'home'
        ? reescrito === r.rota
        : reescrito === r.rota || reescrito.startsWith(`${r.rota}/`)
    if (bate && (!achado || r.rota.length > achado.rota.length)) achado = r
  }
  return achado
}
