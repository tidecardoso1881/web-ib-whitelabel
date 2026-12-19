import { Pressable, Text, View } from 'react-native'
import { useTema } from './tema'
import { valorMonetario } from './valor'
interface LinhaListaProps {
  titulo: string
  subtitulo?: string
  valor?: number
  oculto?: boolean
  aoTocar?: () => void
}
export function LinhaLista({ titulo, subtitulo, valor, oculto = false, aoTocar }: LinhaListaProps) {
  const s = useTema()
  const dinheiro = valor === undefined ? undefined : valorMonetario(valor, oculto)
  const conteudo = (
    <>
      <View style={s.flex}>
        <Text style={s.forte}>{titulo}</Text>
        {subtitulo && <Text style={s.detalhe}>{subtitulo}</Text>}
      </View>
      {dinheiro && <Text style={s.texto}>{dinheiro}</Text>}
      {aoTocar && <Text style={s.icone}>›</Text>}
    </>
  )
  const estilo = [s.linha, s.faixa]
  return aoTocar ? (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[titulo, subtitulo, dinheiro].filter(Boolean).join(', ')}
      onPress={aoTocar}
      style={estilo}
    >
      {conteudo}
    </Pressable>
  ) : (
    <View style={estilo}>{conteudo}</View>
  )
}
