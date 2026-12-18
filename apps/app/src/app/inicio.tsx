import { router } from 'expo-router'
import { ScrollView, Text, View } from 'react-native'
import { Botao } from '../Botao'
import { useSessao } from '../sessao'
import { useTema } from '../tema'
import { reais } from '../formatar'
import { Movimentos } from '../Movimentos'
export default function Inicio() {
  const s = useTema()
  const { conta, definir } = useSessao()
  if (!conta) return null
  return (
    <ScrollView contentContainerStyle={s.pagina}>
      <View style={s.faixa}>
        <Text accessibilityRole="header" style={s.titulo}>
          Início
        </Text>
        <Botao titulo="Sair" link aoTocar={() => definir(null)} />
      </View>
      <View>
        <Text style={s.secao}>{conta.razaoSocial}</Text>
        <Text style={s.detalhe}>
          Agência {conta.agencia} · Conta {conta.conta}
        </Text>
      </View>
      <View style={s.cartao}>
        <Text style={[s.texto, s.inverso]}>Saldo da conta</Text>
        <Text style={[s.titulo, s.inverso]}>{reais(conta.saldo)}</Text>
      </View>
      <View>
        <Text style={s.secao}>Últimas movimentações</Text>
        <Movimentos conta={conta.id} resumo />
      </View>
      <Botao titulo="Ver extrato" aoTocar={() => router.push('/extrato')} />
    </ScrollView>
  )
}
