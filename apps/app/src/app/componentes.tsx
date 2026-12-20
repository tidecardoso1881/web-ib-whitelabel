import { Redirect } from 'expo-router'
import { Componentes } from '../ui/Componentes'

export default function Catalogo() {
  return __DEV__ ? <Componentes /> : <Redirect href="/" />
}
