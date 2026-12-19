import { Pressable, Text, View } from 'react-native'
import type { Periodo } from '../ui/ChipsPeriodo'
import { useTema } from '../ui/tema'
import { useEstilosInicio } from './estilos'

const dias: Periodo[] = [7, 15, 30, 60]

interface ChipsCompactosProps {
  periodo: Periodo
  contexto: string
  aoMudar: (dias: Periodo) => void
}

/**
 * Escolha de período para o espaço estreito dos cartões de transações: fonte e margem menores que
 * as de `ChipsPeriodo`, para os quatro períodos caberem juntos. É um grupo de rádio (uma opção entre
 * quatro), que expõe a opção atual também na web, e o rótulo do grupo diz a qual bloco ele pertence,
 * já que a Início tem três grupos de períodos.
 */
export function ChipsCompactos({ periodo, contexto, aoMudar }: ChipsCompactosProps) {
  const s = useTema()
  const e = useEstilosInicio()
  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel={`Período, ${contexto}`}
      style={e.chipsCompactos}
    >
      {dias.map((d) => {
        const ativo = periodo === d
        const rotulo = `Últimos ${d} dias`
        return (
          <Pressable
            key={d}
            accessibilityRole="radio"
            aria-checked={ativo}
            accessibilityLabel={rotulo}
            onPress={() => aoMudar(d)}
            style={s.toque}
          >
            <View style={[s.chip, e.chipCompacto, ativo && s.primario]}>
              <Text style={[s.texto, e.textoChip, ativo && s.inverso]}>{ativo ? rotulo : d}</Text>
            </View>
          </Pressable>
        )
      })}
    </View>
  )
}
