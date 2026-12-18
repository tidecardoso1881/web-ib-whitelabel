import { ScrollView, View, type DimensionValue } from 'react-native'
import { useTema } from '../ui/tema'
import { useEstilosInicio, u } from './estilos'

function Bloco({ largura = '100%', altura }: { largura?: DimensionValue; altura: number }) {
  const e = useEstilosInicio()
  return <View style={[e.bloco, { width: largura, height: altura }]} />
}

/** Estado de carregamento da tela Início (frame 01): as mesmas áreas da tela pronta, sem conteúdo. */
export function Esqueleto() {
  const s = useTema()
  const e = useEstilosInicio()
  const marcaBloco = (largura: DimensionValue, altura: number) => (
    <View style={[e.blocoMarca, { width: largura, height: altura }]} />
  )
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel="Carregando a tela inicial"
      aria-busy
      style={e.raiz}
    >
      <View style={[s.cabecalho, s.cabecalhoConta]}>
        <View style={e.coluna}>
          <View style={e.topo}>
            {marcaBloco(20 * u, 6 * u)}
            <View style={e.acoesTopo}>
              {marcaBloco(10 * u, 10 * u)}
              {marcaBloco(10 * u, 10 * u)}
            </View>
          </View>
          {marcaBloco('100%', 10 * u)}
          {marcaBloco('100%', 12 * u)}
        </View>
      </View>
      <ScrollView scrollEnabled={false} contentContainerStyle={s.pagina}>
        <View style={s.faixa}>
          {[0, 1, 2].map((posicao) => (
            <Bloco key={posicao} largura={22.5 * u} altura={22.5 * u} />
          ))}
        </View>
        <View style={s.grupo}>
          <Bloco largura="55%" altura={6 * u} />
          <Bloco altura={76 * u} />
          <Bloco altura={16 * u} />
        </View>
        <View style={s.grupo}>
          <Bloco largura="55%" altura={6 * u} />
          <View style={e.acessos}>
            <View style={s.flex}>
              <Bloco altura={22 * u} />
            </View>
            <View style={s.flex}>
              <Bloco altura={22 * u} />
            </View>
          </View>
        </View>
        <Bloco altura={48 * u} />
        <View style={s.grupo}>
          <Bloco largura="55%" altura={6 * u} />
          <Bloco altura={8 * u} />
          <Bloco altura={62 * u} />
        </View>
        <Bloco altura={16 * u} />
        <Bloco altura={16 * u} />
      </ScrollView>
    </View>
  )
}
