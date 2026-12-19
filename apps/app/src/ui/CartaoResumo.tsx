import type { ReactNode } from 'react'
import { View, Text } from 'react-native'
import { useTema } from './tema'
interface CartaoResumoProps {
  titulo: string
  children: ReactNode
  /** Conteúdo ao lado do título, à direita (por exemplo, o saldo líquido do período). */
  lateral?: ReactNode
  /** Sem a caixa com borda: o conteúdo fica direto na página, como no protótipo do Pix. */
  solto?: boolean
}
export function CartaoResumo({ titulo, children, lateral, solto = false }: CartaoResumoProps) {
  const s = useTema()
  const cabeca = (
    <Text accessibilityRole="header" style={s.titulo}>
      {titulo}
    </Text>
  )
  return (
    <View style={s.grupo}>
      {lateral ? (
        <View style={s.faixa}>
          {cabeca}
          {lateral}
        </View>
      ) : (
        cabeca
      )}
      <View style={solto ? s.grupo : s.resumo}>{children}</View>
    </View>
  )
}
