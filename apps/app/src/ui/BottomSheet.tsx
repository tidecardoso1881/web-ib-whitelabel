import type { ReactNode } from 'react'
import { Modal, Pressable, ScrollView, Text, View, StyleSheet } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useTema } from './tema'
interface BottomSheetProps {
  titulo: string
  aberto: boolean
  aoFechar: () => void
  children: ReactNode
}
export function BottomSheet({ titulo, aberto, aoFechar, children }: BottomSheetProps) {
  const s = useTema()
  const { bottom } = useSafeAreaInsets()
  return (
    <Modal visible={aberto} transparent onRequestClose={aoFechar}>
      <View style={s.sombra}>
        <Pressable
          accessible={false}
          aria-hidden
          style={StyleSheet.absoluteFill}
          onPress={aoFechar}
        />
        <View
          style={[s.painel, { paddingBottom: s.painel.padding + bottom }]}
          accessibilityViewIsModal
          onAccessibilityEscape={aoFechar}
        >
          <View style={s.alca} />
          <View style={s.faixa}>
            <Text accessibilityRole="header" style={[s.titulo, s.flex]}>
              {titulo}
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Fechar"
              onPress={aoFechar}
              style={s.toque}
            >
              <Text style={s.icone}>×</Text>
            </Pressable>
          </View>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={s.grupo}>
            {children}
          </ScrollView>
        </View>
      </View>
    </Modal>
  )
}
