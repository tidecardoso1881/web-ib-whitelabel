import { Text, View } from 'react-native'
import { useTema } from '../ui'
import { modoDemo } from './cliente'

/** Faixa fixa no topo da tela que avisa que os dados são fictícios. Só aparece no modo demonstração. */
export function FaixaDemo() {
  const s = useTema()
  if (!modoDemo) return null
  return (
    <View style={[s.inativo, { alignItems: 'center', paddingVertical: s.grupo.gap }]}>
      <Text style={[s.detalhe, { color: s.texto.color, fontWeight: '600' }]}>
        Modo demonstração
      </Text>
    </View>
  )
}
