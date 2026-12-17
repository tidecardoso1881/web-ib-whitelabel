import { Pressable, Text, View } from 'react-native'
import { marca, useTema } from './tema'
import { valorMonetario } from './valor'
interface CabecalhoProps {
  empresa: string
  conta: string
  saldo: number
  oculto: boolean
  aoAlternar: () => void
  aoTrocar: () => void
  aoVerExtrato?: () => void
}
export function Cabecalho({
  empresa,
  conta,
  saldo,
  oculto,
  aoAlternar,
  aoTrocar,
  aoVerExtrato,
}: CabecalhoProps) {
  const s = useTema()
  return (
    <View style={s.cabecalho}>
      <Text style={[s.titulo, s.inverso]}>{marca.name}</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Trocar de conta, ${empresa}, ${conta}`}
        onPress={aoTrocar}
        style={s.faixa}
      >
        <View style={s.flex}>
          <Text style={[s.texto, s.inverso]}>{empresa}</Text>
          <Text style={[s.detalhe, s.inverso]}>{conta}</Text>
        </View>
        <Text style={[s.icone, s.inverso]}>⇄</Text>
      </Pressable>
      <View style={s.faixa}>
        <View style={s.flex}>
          <Text style={[s.detalhe, s.inverso]}>Saldo disponível</Text>
          <View style={s.faixa}>
            <Text style={s.saldo}>{valorMonetario(saldo, oculto)}</Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={oculto ? 'Mostrar valores' : 'Ocultar valores'}
              onPress={aoAlternar}
              style={s.toque}
            >
              <View style={s.olho}>
                <View style={s.pupila} />
              </View>
              {oculto && <View style={s.risco} />}
            </Pressable>
          </View>
        </View>
        {aoVerExtrato && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Ver extrato"
            style={s.toque}
            onPress={aoVerExtrato}
          >
            <Text style={[s.detalhe, s.inverso]}>Ver extrato ›</Text>
          </Pressable>
        )}
      </View>
    </View>
  )
}
