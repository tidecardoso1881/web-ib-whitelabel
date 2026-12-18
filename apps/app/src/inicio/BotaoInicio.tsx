import { Pressable, Text } from 'react-native'
import { useTema } from '../ui/tema'

/** Botão flutuante que volta ao início, como o "Início" do frame de Trocar de conta. */
export function BotaoInicio({ aoTocar }: { aoTocar: () => void }) {
  const s = useTema()
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Início"
      onPress={aoTocar}
      style={({ pressed }) => [s.toque, s.flutuante, pressed && s.pressionado]}
    >
      <Text style={[s.icone, s.inverso]}>⌂</Text>
      <Text style={[s.detalhe, s.inverso]}>Início</Text>
    </Pressable>
  )
}
