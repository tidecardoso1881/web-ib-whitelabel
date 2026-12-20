import { Pressable, Text, View } from 'react-native'
import { useTema } from '../ui'

// Ícones desenhados com View (o app não tem biblioteca de ícones), em pontos. A cor vem do tema.
const circulo = 44 // área de toque mínima de um botão de ícone

/** Dois quadrados de cantos arredondados, um atrás do outro. */
export function IconeCopiar() {
  const s = useTema()
  const cor = s.texto.color
  const quadrado = {
    position: 'absolute',
    width: 12,
    height: 14,
    borderRadius: 2,
    borderWidth: 2,
    borderColor: cor,
  } as const
  return (
    <View aria-hidden style={{ width: 20, height: 22 }}>
      <View style={[quadrado, { left: 6, top: 0 }]} />
      <View style={[quadrado, { left: 1, top: 6, backgroundColor: s.alca.backgroundColor }]} />
    </View>
  )
}

/** Três pontos ligados por duas linhas, o ícone de compartilhar. */
export function IconeCompartilhar() {
  const cor = useTema().texto.color
  const ponto = (left: number, top: number) => (
    <View
      style={{
        position: 'absolute',
        left,
        top,
        width: 7,
        height: 7,
        borderRadius: 4,
        backgroundColor: cor,
      }}
    />
  )
  const haste = (top: number, rotate: string) => (
    <View
      style={{
        position: 'absolute',
        left: 5,
        top,
        width: 10,
        height: 2,
        backgroundColor: cor,
        transform: [{ rotate }],
      }}
    />
  )
  return (
    <View aria-hidden style={{ width: 20, height: 22 }}>
      {haste(6, '-30deg')}
      {haste(14, '30deg')}
      {ponto(0, 8)}
      {ponto(13, 1)}
      {ponto(13, 14)}
    </View>
  )
}

/** Botão redondo cinza com um ícone dentro, com a área de toque de 44 pt. */
export function BotaoIcone({
  rotulo,
  aoTocar,
  children,
}: {
  rotulo: string
  aoTocar: () => void
  children: React.ReactNode
}) {
  const s = useTema()
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={rotulo}
      onPress={aoTocar}
      style={({ pressed }) => [
        {
          width: circulo,
          height: circulo,
          borderRadius: circulo / 2,
          backgroundColor: s.alca.backgroundColor,
          alignItems: 'center',
          justifyContent: 'center',
        },
        pressed && s.pressionado,
      ]}
    >
      {children}
    </Pressable>
  )
}

/** Check dentro de um círculo vazado, o ícone das aprovações. */
export function IconeAprovacao() {
  const s = useTema()
  return (
    <View
      aria-hidden
      style={{
        width: 28,
        height: 28,
        borderRadius: 14,
        borderWidth: 2,
        borderColor: s.texto.color,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Text style={[s.forte, { lineHeight: 18 }]}>✓</Text>
    </View>
  )
}
