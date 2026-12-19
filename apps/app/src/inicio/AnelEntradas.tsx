import { StyleSheet, Text, View } from 'react-native'
import { u, useEstilosInicio } from './estilos'

const trechos = Array.from({ length: 120 }, (_, ordem) => ordem)

interface AnelEntradasProps {
  fracao: number
  titulo: string
  valor: string
  descricao: string
  tamanho?: number
}

/**
 * Anel de progresso feito de 120 pequenos trechos girados em volta do centro. Não usa SVG,
 * então funciona igual no navegador e no celular com as dependências que o app já tem.
 */
export function AnelEntradas({
  fracao,
  titulo,
  valor,
  descricao,
  tamanho = 44 * u,
}: AnelEntradasProps) {
  const e = useEstilosInicio()
  const cheios = Math.round(Math.min(Math.max(fracao, 0), 1) * trechos.length)
  const espessura = 3 * u
  // Um pouco mais largos que o passo do anel, para os trechos se encostarem e formarem um arco contínuo.
  const largura = ((Math.PI * (tamanho - espessura)) / trechos.length) * 1.15
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={descricao}
      style={[e.anel, { width: tamanho, height: tamanho }]}
    >
      {trechos.map((ordem) => (
        <View
          key={ordem}
          pointerEvents="none"
          style={[
            StyleSheet.absoluteFill,
            { transform: [{ rotate: `${(ordem * 360) / trechos.length}deg` }] },
          ]}
        >
          <View
            style={[
              e.segmento,
              ordem < cheios ? e.segmentoCheio : e.segmentoVazio,
              { left: (tamanho - largura) / 2, width: largura, height: espessura },
            ]}
          />
        </View>
      ))}
      <View style={e.centroAnel}>
        <Text style={e.centroTitulo}>{titulo}</Text>
        <Text style={e.centroValor}>{valor}</Text>
      </View>
    </View>
  )
}
