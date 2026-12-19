import type { ReactNode } from 'react'
import { Pressable, ScrollView, Text, View } from 'react-native'
import { useTema } from './tema'
interface CartaoAtalhoProps {
  icone: ReactNode
  rotulo: string
  aoTocar: () => void
  /** Quadrado só com o ícone e o rótulo abaixo dele, como no Painel Pix do protótipo. */
  quadrado?: boolean
}
const lado = 56 // lado do quadrado, em pontos
const coluna = 72 // largura de cada atalho: cabe "automático" em duas linhas
export function CartaoAtalho({ icone, rotulo, aoTocar, quadrado = false }: CartaoAtalhoProps) {
  const s = useTema()
  const glifo = typeof icone === 'string' ? <Text style={s.icone}>{icone}</Text> : icone
  if (quadrado)
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={rotulo.replace('\n', ' ')}
        onPress={aoTocar}
        style={({ pressed }) => [
          { width: coluna, alignItems: 'center', gap: 6 },
          pressed && s.pressionado,
        ]}
      >
        <View
          style={[
            s.atalho,
            {
              width: lado,
              height: lado,
              minWidth: 0,
              minHeight: 0,
              padding: 0,
              alignItems: 'center',
              justifyContent: 'center',
            },
          ]}
        >
          {glifo}
        </View>
        <Text style={[s.detalhe, { textAlign: 'center' }]}>{rotulo}</Text>
      </Pressable>
    )
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={rotulo}
      onPress={aoTocar}
      style={({ pressed }) => [s.atalho, pressed && s.pressionado]}
    >
      {glifo}
      <Text style={s.detalhe}>{rotulo}</Text>
    </Pressable>
  )
}
export function FaixaAtalhos({
  children,
  juntos = false,
}: {
  children: ReactNode
  juntos?: boolean
}) {
  const s = useTema()
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={juntos ? [s.faixaAtalhos, { gap: 8 }] : s.faixaAtalhos}
    >
      {children}
    </ScrollView>
  )
}
