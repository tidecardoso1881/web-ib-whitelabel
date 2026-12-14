import { redirect } from 'react-router'
import { recursoLiberado } from '@/config/useRecurso'
import { transferenciaPath } from '../comum/rotas'

/**
 * Entrada de Pagar (`loader` da rota): manda para a primeira aba liberada (boleto, depois contas
 * e tributos). Com as duas bloqueadas, segue para o boleto, onde a tela de recurso bloqueado
 * aparece como em qualquer outra área.
 *
 * É redirecionamento da rota, não `<Navigate>` dentro de um efeito: o endereço `/pagar` nunca entra
 * no histórico e não sobra efeito pendente. Com o efeito, se a pessoa clicasse em Voltar logo depois
 * de abrir Pagar, o efeito rodava depois e trocava o painel (a entrada atual do histórico) pelo
 * boleto: o Voltar parecia não funcionar.
 */
export function entradaDePagar() {
  const boleto = recursoLiberado('pagar.boleto')
  const convenios = recursoLiberado('pagar.convenios')
  return redirect(`${transferenciaPath('pagar')}/${!boleto && convenios ? 'convenios' : 'boleto'}`)
}
