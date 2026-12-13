import './web'
import { escolherImplementacao, modoServicos } from './http'
import { assinar as assinarSimulado } from './simulado/assinaturas'
import { acessosSimulado } from './simulado/acessos'
import { aprovacoesSimulado } from './simulado/aprovacoes'
import { cartoesSimulado } from './simulado/cartoes'
import { cobrancaSimulado } from './simulado/cobranca'
import { contasSimulado } from './simulado/contas'
import { favorecidosSimulado } from './simulado/favorecidos'
import { lancamentosSimulado } from './simulado/lancamentos'
import { limitesSimulado } from './simulado/limites'
import { notificacoesSimulado } from './simulado/notificacoes'
import { pixSimulado } from './simulado/pix'
import { transferenciasSimulado } from './simulado/transferencias'
import { usuarioSimulado } from './simulado/usuario'

export const servicos = {
  acessos: escolherImplementacao(acessosSimulado),
  aprovacoes: escolherImplementacao(aprovacoesSimulado),
  cartoes: escolherImplementacao(cartoesSimulado),
  cobranca: escolherImplementacao(cobrancaSimulado),
  contas: escolherImplementacao(contasSimulado),
  favorecidos: escolherImplementacao(favorecidosSimulado),
  lancamentos: escolherImplementacao(lancamentosSimulado),
  limites: escolherImplementacao(limitesSimulado),
  notificacoes: escolherImplementacao(notificacoesSimulado),
  pix: escolherImplementacao(pixSimulado),
  transferencias: escolherImplementacao(transferenciasSimulado),
  usuario: escolherImplementacao(usuarioSimulado),
}

export type DominioServico = keyof typeof servicos

export function assinar(dominio: DominioServico, callback: () => void) {
  if (modoServicos() === 'api') return () => {}
  return assinarSimulado(dominio, callback)
}

export { ErroServico, modoServicos } from './http'
export type { Lancamento } from './contratos/lancamentos'
export { chooseAccount, endSession, startSession } from '@/demo/session'
export { demoUser, findAccount, type DemoAccount } from '@/demo/usuarios'
export { excedeAlcada } from '@/demo/limites'
