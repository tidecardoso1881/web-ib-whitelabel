import { useState } from 'react'
import { ScrollView, View, Text } from 'react-native'
import { Botao } from '../Botao'
import { useTema } from '../tema'
import { useSessao } from '../sessao'
import { cliente } from '../servicos/cliente'
import { FaixaDemo } from '../servicos/FaixaDemo'

export default function Entrar() {
  const s = useTema()
  const { definir } = useSessao()
  const [estado, mudar] = useState<'pronto' | 'erro' | 'entrando'>('pronto')
  async function entrar() {
    mudar('entrando')
    try {
      definir(await cliente.entrar())
    } catch {
      mudar('erro')
    }
  }
  return (
    <>
      <FaixaDemo />
      <ScrollView contentContainerStyle={s.pagina}>
        <View style={s.selo}>
          <Text style={[s.rotulo, s.inverso]}>CONTA PJ</Text>
        </View>
        <View style={s.capa}>
          <View style={s.grafico}>
            <View style={[s.barra, s.curta]} />
            <View style={[s.barra, s.media]} />
            <View style={[s.barra, s.longa]} />
          </View>
          <Text accessibilityRole="header" style={s.titulo}>
            Acesse sua conta
          </Text>
          <Text style={s.texto}>Consulte o saldo e acompanhe as movimentações da sua empresa.</Text>
        </View>
        <Text style={s.detalhe}>
          Acesso de demonstração. Você entra sem senha e usa dados fictícios.
        </Text>
        {estado === 'erro' && (
          <Text accessibilityRole="alert" style={s.texto}>
            Não foi possível entrar. Tente de novo.
          </Text>
        )}
        <Botao
          titulo={estado === 'entrando' ? 'Entrando…' : 'Entrar'}
          ocupado={estado === 'entrando'}
          aoTocar={entrar}
        />
      </ScrollView>
    </>
  )
}
