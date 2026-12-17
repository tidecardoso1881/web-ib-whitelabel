import { router } from 'expo-router'
import { ScrollView, Text, View } from 'react-native'
import { Botao } from '../Botao'
import { useSessao } from '../sessao'
import { useTema } from '../tema'
import { Movimentos } from '../Movimentos'
export default function Extrato() {
  const s = useTema()
  const { conta } = useSessao()
  if (!conta) return null
  return (
    <ScrollView contentContainerStyle={s.pagina}>
      <View style={s.faixa}>
        <Text accessibilityRole="header" style={s.titulo}>
          Extrato
        </Text>
        <Botao titulo="Voltar ao início" link aoTocar={() => router.back()} />
      </View>
      <View>
        <Text style={s.secao}>{conta.razaoSocial}</Text>
        <Text style={s.detalhe}>
          Agência {conta.agencia} · Conta {conta.conta}
        </Text>
      </View>
      <Movimentos conta={conta.id} />
    </ScrollView>
  )
}
