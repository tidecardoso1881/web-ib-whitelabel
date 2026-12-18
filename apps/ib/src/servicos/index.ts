import './web'
import { obterMarca } from './marcas'
import { escolherImplementacao, modoServicos } from './http'
import { assinar as assinarSimulado } from './simulado/assinaturas'
import { acessosSimulado } from './simulado/acessos'
import { ajudaSimulado } from './simulado/ajuda'
import { aprovacoesSimulado } from './simulado/aprovacoes'
import { cartoesSimulado } from './simulado/cartoes'
import { cobrancaSimulado } from './simulado/cobranca'
import { contasSimulado } from './simulado/contas'
import { creditoSimulado } from './simulado/credito'
import { ddaSimulado } from './simulado/dda'
import { favorecidosSimulado } from './simulado/favorecidos'
import { lancamentosSimulado } from './simulado/lancamentos'
import { limitesSimulado } from './simulado/limites'
import { linksPagamentoSimulado } from './simulado/linksPagamento'
import { lotesSimulado } from './simulado/lotes'
import { multicontasSimulado } from './simulado/multicontas'
import { notificacoesSimulado } from './simulado/notificacoes'
import { homeSimulado } from './simulado/home'
import { painelInicial, pixSimulado } from './simulado/pix'
import { tarifasSimulado } from './simulado/tarifas'
import { pagamentosSimulado } from './simulado/pagamentos'
import { transferenciasSimulado } from './simulado/transferencias'
import { usuarioSimulado } from './simulado/usuario'

export const servicos = {
  acessos: escolherImplementacao(acessosSimulado),
  ajuda: escolherImplementacao(ajudaSimulado),
  aprovacoes: escolherImplementacao(aprovacoesSimulado),
  cartoes: escolherImplementacao(cartoesSimulado),
  cobranca: escolherImplementacao(cobrancaSimulado),
  contas: escolherImplementacao(contasSimulado),
  credito: escolherImplementacao(creditoSimulado),
  dda: escolherImplementacao(ddaSimulado),
  favorecidos: escolherImplementacao(favorecidosSimulado),
  lancamentos: escolherImplementacao(lancamentosSimulado),
  limites: escolherImplementacao(limitesSimulado),
  linksPagamento: escolherImplementacao(linksPagamentoSimulado),
  marcas: { obter: obterMarca },
  lotes: escolherImplementacao(lotesSimulado),
  multicontas: escolherImplementacao(multicontasSimulado),
  notificacoes: escolherImplementacao(notificacoesSimulado),
  home: escolherImplementacao(homeSimulado),
  pix: escolherImplementacao(pixSimulado),
  tarifas: escolherImplementacao(tarifasSimulado),
  pagamentos: escolherImplementacao(pagamentosSimulado),
  transferencias: escolherImplementacao(transferenciasSimulado),
  usuario: escolherImplementacao(usuarioSimulado),
}

export function dadosIniciaisPix(conta: string) {
  return modoServicos() === 'simulado' ? painelInicial(conta) : undefined
}

export type DominioServico = keyof typeof servicos

export function assinar(dominio: DominioServico, callback: () => void) {
  if (modoServicos() === 'api') return () => {}
  return assinarSimulado(dominio, callback)
}

export { ErroServico, modoServicos } from './http'
export type { Lancamento } from '@ib/contratos/lancamentos'
export { chooseAccount, endSession, startSession } from '@/demo/session'
export { demoUser, findAccount, type DemoAccount } from '@/demo/usuarios'
export { excedeAlcada } from '@/demo/limites'
