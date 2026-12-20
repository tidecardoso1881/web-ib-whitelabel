import { useState } from 'react'
import { TextInput, View, Text, type TextInputProps } from 'react-native'
import { useTema } from './tema'
interface CampoProps extends TextInputProps {
  rotulo: string
  erro?: string
}
export function Campo({ rotulo, erro, onFocus, onBlur, style, ...props }: CampoProps) {
  const s = useTema()
  const [foco, definir] = useState(false)
  return (
    <View style={s.grupo}>
      <Text style={s.forte}>{rotulo}</Text>
      <TextInput
        placeholderTextColor={s.detalhe.color}
        maxLength={120}
        {...props}
        accessibilityLabel={rotulo}
        accessibilityHint={erro}
        onFocus={(e) => {
          definir(true)
          onFocus?.(e)
        }}
        onBlur={(e) => {
          definir(false)
          onBlur?.(e)
        }}
        style={[s.campo, foco && s.foco, style]}
      />
      {erro && (
        <Text accessibilityRole="alert" style={s.erro}>
          {erro}
        </Text>
      )}
    </View>
  )
}
