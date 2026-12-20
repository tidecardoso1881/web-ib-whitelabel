import { Pressable, Text } from 'react-native'
import { useTema } from './tema'
interface BotaoAtalhosProps {
  aoTocar: () => void
}
export function BotaoAtalhos({ aoTocar }: BotaoAtalhosProps) {
  const s = useTema()
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Atalhos"
      onPress={aoTocar}
      style={[s.toque, s.flutuante]}
    >
      <Text style={[s.icone, s.inverso]}>☰</Text>
      <Text style={[s.detalhe, s.inverso]}>Atalhos</Text>
    </Pressable>
  )
}
