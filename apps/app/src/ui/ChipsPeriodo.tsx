import { Pressable, ScrollView, Text, View } from 'react-native'
import { useTema } from './tema'
const dias = [7, 15, 30, 60] as const
export type Periodo = (typeof dias)[number]
interface ChipsPeriodoProps {
  periodo: Periodo
  aoMudar: (dias: Periodo) => void
}
export function ChipsPeriodo({ periodo, aoMudar }: ChipsPeriodoProps) {
  const s = useTema()
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.faixa}>
      {dias.map((d) => {
        const ativo = periodo === d
        const rotulo = `Últimos ${d} dias`
        return (
          <Pressable
            key={d}
            accessibilityRole="button"
            accessibilityState={{ selected: ativo }}
            accessibilityLabel={rotulo}
            onPress={() => aoMudar(d)}
            style={s.toque}
          >
            <View style={[s.chip, ativo && s.primario]}>
              <Text style={[s.texto, ativo && s.inverso]}>{ativo ? rotulo : d}</Text>
            </View>
          </Pressable>
        )
      })}
    </ScrollView>
  )
}
