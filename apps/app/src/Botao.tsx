import { Pressable, Text } from 'react-native'
import { useTema } from './tema'
interface BotaoProps {
  titulo: string
  aoTocar: () => void
  link?: boolean
  ocupado?: boolean
}
export function Botao({ titulo, aoTocar, link, ocupado }: BotaoProps) {
  const s = useTema()
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={titulo}
      accessibilityState={{ busy: ocupado }}
      disabled={ocupado}
      onPress={aoTocar}
      style={({ pressed }) => [link ? s.link : s.acao, pressed && s.pressionado]}
    >
      <Text style={[s.texto, link ? s.sublinhado : s.inverso]}>{titulo}</Text>
    </Pressable>
  )
}
