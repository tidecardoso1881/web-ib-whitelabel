import { Redirect } from 'expo-router'
import { TelaFiltrarContas } from '../../inicio/TelaFiltrarContas'
import { useSessao } from '../../sessao'

export default function FiltrarContas() {
  const { conta } = useSessao()
  return conta ? <TelaFiltrarContas /> : <Redirect href="/" />
}
