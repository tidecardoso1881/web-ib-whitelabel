import { Redirect } from 'expo-router'
import { TelaQrCode } from '../../inicio/TelaQrCode'
import { useSessao } from '../../sessao'

export default function QrCode() {
  const { conta } = useSessao()
  return conta ? <TelaQrCode /> : <Redirect href="/" />
}
