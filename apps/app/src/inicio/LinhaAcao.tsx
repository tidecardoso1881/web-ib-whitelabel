import { Pressable, Text, View } from 'react-native'
import { useTema } from '../ui/tema'
import { useEstilosInicio } from './estilos'

interface LinhaAcaoProps {
  icone: string
  titulo: string
  detalhe: string
  aoTocar: () => void
}

export function LinhaAcao({ icone, titulo, detalhe, aoTocar }: LinhaAcaoProps) {
  const s = useTema()
  const e = useEstilosInicio()
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${titulo}. ${detalhe}`}
      onPress={aoTocar}
      style={({ pressed }) => [e.acao, pressed && s.pressionado]}
    >
      <View style={e.iconeAcao}>
        <Text style={s.icone}>{icone}</Text>
      </View>
      <View style={s.flex}>
        <Text style={s.forte}>{titulo}</Text>
        <Text style={s.detalhe}>{detalhe}</Text>
      </View>
      <View style={e.redondo}>
        <Text style={s.forte}>›</Text>
      </View>
    </Pressable>
  )
}
