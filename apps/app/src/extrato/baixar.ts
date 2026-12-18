import { Share } from 'react-native'
export async function baixar(titulo: string, message: string) {
  await Share.share({ title: titulo, message: titulo + '\n' + message })
}
