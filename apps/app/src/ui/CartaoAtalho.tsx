import type { ReactNode } from 'react'
import { Pressable, ScrollView, Text } from 'react-native'
import { useTema } from './tema'
interface CartaoAtalhoProps {
  icone: ReactNode
  rotulo: string
  aoTocar: () => void
}
export function CartaoAtalho({ icone, rotulo, aoTocar }: CartaoAtalhoProps) {
  const s = useTema()
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={rotulo}
      onPress={aoTocar}
      style={({ pressed }) => [s.atalho, pressed && s.pressionado]}
    >
      {typeof icone === 'string' ? <Text style={s.icone}>{icone}</Text> : icone}
      <Text style={s.detalhe}>{rotulo}</Text>
    </Pressable>
  )
}
export function FaixaAtalhos({ children }: { children: ReactNode }) {
  const s = useTema()
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={s.faixaAtalhos}
    >
      {children}
    </ScrollView>
  )
}
