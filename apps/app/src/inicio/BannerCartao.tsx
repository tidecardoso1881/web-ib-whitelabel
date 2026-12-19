import { Text, View } from 'react-native'
import { BotaoPrimario } from '../ui/BotaoPrimario'
import { useEstilosInicio } from './estilos'

/** Convite ao cartão de débito. A arte é um cartão neutro, sem bandeira nem marca de banco. */
export function BannerCartao({ aoPedir }: { aoPedir: () => void }) {
  const e = useEstilosInicio()
  return (
    <View style={e.banner}>
      <View accessible={false} importantForAccessibility="no-hide-descendants" style={e.arte}>
        <View style={e.cartaoArte}>
          <View style={e.chipArte} />
        </View>
      </View>
      <View style={e.textoBanner}>
        <Text accessibilityRole="header" style={e.destaque}>
          Segurança, praticidade e controle total dos seus gastos
        </Text>
        <Text style={e.apoio}>
          Simplifique a gestão das suas finanças com nosso cartão de débito
        </Text>
        <BotaoPrimario titulo="Peça o seu" aoTocar={aoPedir} />
      </View>
    </View>
  )
}
