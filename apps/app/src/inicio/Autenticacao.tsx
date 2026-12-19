import { Pressable, Text, View } from 'react-native'
import { useTema } from '../ui/tema'
import { useEstilosInicio } from './estilos'

interface AutenticacaoProps {
  aoAbrirToken: () => void
  aoAbrirQr: () => void
}

function CartaoAcesso({
  icone,
  rotulo,
  aoTocar,
}: {
  icone: string
  rotulo: string
  aoTocar: () => void
}) {
  const s = useTema()
  const e = useEstilosInicio()
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={rotulo}
      onPress={aoTocar}
      style={({ pressed }) => [e.acesso, pressed && s.pressionado]}
    >
      <Text style={s.icone}>{icone}</Text>
      <Text style={s.texto}>{rotulo}</Text>
    </Pressable>
  )
}

export function Autenticacao({ aoAbrirToken, aoAbrirQr }: AutenticacaoProps) {
  const s = useTema()
  const e = useEstilosInicio()
  return (
    <View style={s.grupo}>
      <Text accessibilityRole="header" style={s.titulo}>
        Autenticação
      </Text>
      <View style={e.acessos}>
        <CartaoAcesso icone="◈" rotulo="Token" aoTocar={aoAbrirToken} />
        <CartaoAcesso icone="▦" rotulo="QR code" aoTocar={aoAbrirQr} />
      </View>
    </View>
  )
}
