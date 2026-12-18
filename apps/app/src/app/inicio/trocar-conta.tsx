import { Redirect } from 'expo-router'
import { TelaTrocarConta } from '../../inicio/TelaTrocarConta'
import { useSessao } from '../../sessao'

// Fica em app/inicio/ e não num grupo "(inicio)": ao entrar, o layout cai na primeira rota livre pela
// ordem do Expo Router, que põe grupos na frente e depois os nomes mais curtos. Os caminhos
// "inicio/…" são mais longos que "inicio", então a Home continua sendo a primeira tela depois do login.
// Estas rotas não estão no guard do layout, então sem conta voltam para a entrada.
export default function TrocarConta() {
  const { conta } = useSessao()
  return conta ? <TelaTrocarConta /> : <Redirect href="/" />
}
