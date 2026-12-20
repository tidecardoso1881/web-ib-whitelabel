import { useState, type ReactNode } from 'react'
import { Contexto, useEstado, usePix } from './usePix'
import { router, Stack } from 'expo-router'
import { Pressable, ScrollView, Text, View } from 'react-native'
import type { ContaBancaria } from '@ib/contratos/contas'
import { useSessao } from '../sessao'
import Entrar from '../app/index'
import { useTema, Cabecalho, BottomSheet, LinhaLista, BotaoSecundario } from '../ui'
function Area({ conta }: { conta: ContaBancaria }) {
  const estado = useEstado(conta)
  const s = useTema()
  return (
    <Contexto.Provider value={estado}>
      <Stack screenOptions={{ headerShown: false, contentStyle: s.tela }} />
    </Contexto.Provider>
  )
}
export function AreaPix() {
  const { conta } = useSessao()
  return conta ? <Area key={conta.id} conta={conta} /> : <Entrar />
}
export function Contas({
  aoEscolher,
  outras = false,
}: {
  aoEscolher: (c: ContaBancaria) => void
  outras?: boolean
}) {
  const { contas, conta, erro, tentar } = usePix()
  const s = useTema()
  if (erro) return <BotaoSecundario titulo="Tentar carregar contas novamente" aoTocar={tentar} />
  if (!contas.length) return <Text style={s.texto}>Carregando contas…</Text>
  return (
    <>
      {contas
        .filter((c) => !outras || c.id !== conta.id)
        .map((c) => (
          <LinhaLista
            key={c.id}
            titulo={c.razaoSocial}
            subtitulo={`Agência ${c.agencia} · Conta ${c.conta}`}
            aoTocar={() => aoEscolher(c)}
          />
        ))}
    </>
  )
}
interface TelaProps {
  children: ReactNode
  painel?: boolean
}
export function Tela({ children, painel }: TelaProps) {
  const { conta, oculto, ocultar } = usePix()
  const { definir } = useSessao()
  const [troca, abrir] = useState(false)
  const s = useTema()
  const inicio = () => router.dismissTo('/inicio')
  return (
    <View style={s.tela}>
      <ScrollView keyboardShouldPersistTaps="handled">
        <Cabecalho
          empresa={conta.razaoSocial}
          conta={`Agência ${conta.agencia} · Conta ${conta.conta}`}
          saldo={conta.saldo}
          oculto={oculto}
          aoAlternar={() => ocultar(!oculto)}
          aoTrocar={() => abrir(true)}
        />
        <View style={s.pagina}>
          <View style={s.faixa}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Voltar"
              style={s.toque}
              onPress={() => (router.canGoBack() ? router.back() : inicio())}
            >
              <Text style={s.icone}>‹</Text>
            </Pressable>
            <Text accessibilityRole="header" style={s.titulo}>
              {painel ? '❖ Pix' : '⇄ Transferir'}
            </Text>
            <View style={s.toque} />
          </View>
          {children}
        </View>
      </ScrollView>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Início"
        onPress={inicio}
        style={[s.toque, s.flutuante]}
      >
        <Text style={[s.forte, s.inverso]}>⌂ Início ›</Text>
      </Pressable>
      <BottomSheet aberto={troca} titulo="Trocar de conta" aoFechar={() => abrir(false)}>
        <Contas
          aoEscolher={(c) => {
            abrir(false)
            if (c.id !== conta.id) {
              definir(c)
              router.dismissTo('/pix')
            }
          }}
        />
      </BottomSheet>
    </View>
  )
}
