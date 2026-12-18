import { Redirect } from 'expo-router'

// A pilha raiz pode selecionar o grupo ao encerrar a rota protegida de login.
export default function EntradaPix() {
  return <Redirect href="/inicio" />
}
