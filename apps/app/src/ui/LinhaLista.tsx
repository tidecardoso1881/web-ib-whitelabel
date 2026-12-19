import type { ReactNode } from 'react'
import { Pressable, Text, View } from 'react-native'
import { useTema } from './tema'
import { valorMonetario } from './valor'
interface LinhaListaProps {
  titulo: string
  subtitulo?: string
  valor?: number
  oculto?: boolean
  aoTocar?: () => void
  /** Linha baixa, sem divisória: para listas curtas dentro de um bloco. */
  compacta?: boolean
  /** Ícone à esquerda do título. */
  icone?: ReactNode
  /** A seta de "abrir" dentro de um círculo cinza, em vez da seta solta. */
  setaEmCirculo?: boolean
}
export function LinhaLista({
  titulo,
  subtitulo,
  valor,
  oculto = false,
  aoTocar,
  compacta = false,
  icone,
  setaEmCirculo = false,
}: LinhaListaProps) {
  const s = useTema()
  const dinheiro = valor === undefined ? undefined : valorMonetario(valor, oculto)
  const seta = setaEmCirculo ? (
    <View
      aria-hidden
      style={{
        width: 32,
        height: 32,
        borderRadius: 16,
        backgroundColor: s.alca.backgroundColor,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Text style={s.forte}>›</Text>
    </View>
  ) : (
    <Text style={s.icone}>›</Text>
  )
  const conteudo = (
    <>
      {icone}
      <View style={s.flex}>
        <Text style={s.forte}>{titulo}</Text>
        {subtitulo && <Text style={s.detalhe}>{subtitulo}</Text>}
      </View>
      {dinheiro && <Text style={s.texto}>{dinheiro}</Text>}
      {aoTocar && seta}
    </>
  )
  const estilo = compacta ? [s.faixa, { minHeight: 36, paddingVertical: 4 }] : [s.linha, s.faixa]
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
