import { Text, View } from 'react-native'
import { useTema, valorMonetario } from '../ui'
import { bloqueado, tarifas } from './regras'
interface SaldosProps {
  saldo: number
  oculto: boolean
}
export function Saldos({ saldo, oculto }: SaldosProps) {
  const s = useTema()
  const linhas = [
    ['Tarifas pendentes', tarifas, s.forte.color],
    ['Saldo bloqueado', bloqueado, s.detalhe.color],
    ['Saldo disponível', saldo, s.linha.borderColor],
  ] as const
  return (
    <View style={s.grupo}>
      {linhas.map(([nome, valor, cor]) => (
        <View key={nome} style={s.faixa}>
          <View
            style={{
              width: s.campo.paddingHorizontal,
              height: s.campo.paddingHorizontal,
              borderRadius: s.chip.borderRadius,
              backgroundColor: cor,
            }}
          />
          <Text style={[s.texto, s.flex]}>{nome}</Text>
          <Text style={s.texto}>{valorMonetario(valor, oculto)}</Text>
        </View>
      ))}
      <View
        style={{
          flexDirection: 'row',
          height: s.campo.paddingHorizontal,
          borderRadius: s.botao.borderRadius,
          overflow: 'hidden',
        }}
      >
        {linhas.map(([nome, valor, cor]) => (
          <View
            key={nome}
            style={{
              backgroundColor: cor,
              flex: oculto ? 1 : Math.max(valor, 0),
              minWidth: s.flex.gap,
            }}
          />
        ))}
      </View>
      <View style={s.faixa}>
        <Text style={s.forte}>Saldo total</Text>
        <Text style={s.forte}>{valorMonetario(saldo + bloqueado, oculto)}</Text>
      </View>
    </View>
  )
}
