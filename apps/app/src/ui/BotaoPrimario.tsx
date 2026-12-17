import { Pressable, Text } from 'react-native'
import { useTema } from './tema'

export interface BotaoPrimarioProps {
  titulo: string
  aoTocar: () => void
  desabilitado?: boolean
  ocupado?: boolean
}
export function BotaoPrimario({
  titulo,
  aoTocar,
  desabilitado,
  ocupado,
  secundario = false,
}: BotaoPrimarioProps & { secundario?: boolean }) {
  const s = useTema()
  const inativo = !!(desabilitado || ocupado)
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={titulo}
      accessibilityState={{ disabled: inativo, busy: ocupado }}
      disabled={inativo}
      onPress={aoTocar}
      style={({ pressed }) => [
        s.botao,
        secundario ? s.secundario : s.primario,
        inativo && s.inativo,
        pressed && s.pressionado,
      ]}
    >
      <Text style={[s.forte, !secundario && !inativo && s.inverso]}>{titulo}</Text>
    </Pressable>
  )
}
