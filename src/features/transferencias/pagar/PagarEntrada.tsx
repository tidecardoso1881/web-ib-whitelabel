import { Navigate } from 'react-router'
import { useRecurso } from '@/config/useRecurso'

/**
 * Entrada de Pagar: vai para a primeira aba liberada (boleto, depois contas e tributos). Com as duas
 * bloqueadas, segue para o boleto, onde a tela de recurso bloqueado aparece como em qualquer outra área.
 */
export function PagarEntrada() {
  const boleto = useRecurso('pagar.boleto').liberado
  const convenios = useRecurso('pagar.convenios').liberado
  return <Navigate to={!boleto && convenios ? 'convenios' : 'boleto'} replace />
}
