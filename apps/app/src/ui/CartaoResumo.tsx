import type { ReactNode } from 'react'
import { View, Text } from 'react-native'
import { useTema } from './tema'
interface CartaoResumoProps {
  titulo: string
  children: ReactNode
}
export function CartaoResumo({ titulo, children }: CartaoResumoProps) {
  const s = useTema()
  return (
    <View style={s.grupo}>
      <Text accessibilityRole="header" style={s.titulo}>
        {titulo}
      </Text>
      <View style={s.resumo}>{children}</View>
    </View>
  )
}
