import { Stack } from 'expo-router'
import { useState } from 'react'
import { SafeAreaView } from 'react-native-safe-area-context'
import type { ContaBancaria } from '@ib/contratos/contas'
import { Sessao } from '../sessao'
import { useTema } from '../ui/tema'
import { FaixaDemo } from '../servicos/FaixaDemo'

export default function Layout() {
  const [conta, definir] = useState<ContaBancaria | null>(null)
  const s = useTema()
  return (
    <Sessao.Provider value={{ conta, definir }}>
      <SafeAreaView style={s.tela}>
        <FaixaDemo />
        <Stack screenOptions={{ headerShown: false, contentStyle: s.tela }}>
          <Stack.Protected guard={!conta}>
            <Stack.Screen name="index" options={{ title: 'Entrar' }} />
          </Stack.Protected>
          <Stack.Protected guard={!!conta}>
            <Stack.Screen name="inicio" options={{ title: 'Início' }} />
            <Stack.Screen name="extrato" options={{ title: 'Extrato' }} />
          </Stack.Protected>
        </Stack>
      </SafeAreaView>
    </Sessao.Provider>
  )
}
