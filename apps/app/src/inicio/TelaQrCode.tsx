import { router } from 'expo-router'
import { useMemo } from 'react'
import { Pressable, Text, View } from 'react-native'
import { useSessao } from '../sessao'
import { useTema } from '../ui'
import { u, useEstilosInicio } from './estilos'
import { lado, matrizQr } from './qr'

const celula = 7
const traco = 3
const cantos = [
  { top: 0, left: 0, borderTopWidth: traco, borderLeftWidth: traco },
  { top: 0, right: 0, borderTopWidth: traco, borderRightWidth: traco },
  { bottom: 0, left: 0, borderBottomWidth: traco, borderLeftWidth: traco },
  { bottom: 0, right: 0, borderBottomWidth: traco, borderRightWidth: traco },
] as const

/**
 * Leitor de QR code da demonstração: o fundo é sempre preto, como no protótipo, e nenhuma câmera
 * é aberta. O desenho no centro é só ilustração.
 */
export function TelaQrCode() {
  const s = useTema()
  const e = useEstilosInicio()
  const { conta } = useSessao()
  const matriz = useMemo(() => matrizQr(), [])
  if (!conta) return null
  const margem = (42 * u - lado * celula) / 2
  return (
    <View style={e.leitor}>
      <View accessible={false} importantForAccessibility="no-hide-descendants" style={e.iconeQr}>
        <View style={e.iconeQrCelula} />
        <View style={e.iconeQrCelula} />
        <View style={e.iconeQrCelula} />
        <View style={[e.iconeQrCelula, e.iconeQrPonto]} />
      </View>
      <Text accessibilityRole="header" style={e.leitorTexto}>
        Aponte a câmera para o QR code que aparece no seu monitor
      </Text>
      <View
        accessible
        accessibilityRole="image"
        accessibilityLabel="Área de leitura do QR code, em demonstração"
        style={e.moldura}
      >
        {cantos.map((canto, posicao) => (
          <View key={posicao} style={[e.canto, canto]} />
        ))}
        <View style={e.codigoQr}>
          {matriz.flatMap((linha, y) =>
            linha.map((cheia, x) =>
              cheia ? (
                <View
                  key={`${y}-${x}`}
                  style={[
                    e.celulaQr,
                    {
                      top: margem + y * celula,
                      left: margem + x * celula,
                      width: celula,
                      height: celula,
                    },
                  ]}
                />
              ) : null,
            ),
          )}
        </View>
        <View style={e.varredura} />
      </View>
      <Text style={e.leitorTexto}>
        Leitor de demonstração: nenhuma câmera é aberta nesta versão.
      </Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Voltar"
        onPress={() => router.back()}
        style={[s.toque, s.botao]}
      >
        <Text style={e.leitorTexto}>Voltar</Text>
      </Pressable>
    </View>
  )
}
