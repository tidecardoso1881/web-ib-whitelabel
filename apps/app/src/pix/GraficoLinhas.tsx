import { useMemo, useState } from 'react'
import { StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native'
import { useTema, valorMonetario } from '../ui'
import { dia } from '../formatar'
import {
  marcasEixo,
  picoFluxo,
  pontosSerie,
  posicaoRotulo,
  resumoFluxo,
  tracos,
  trechos,
  type Fluxo,
  type Ponto,
} from './regras'

// Medidas só do gráfico, em pontos. Cores e alturas de texto vêm do tema.
const rotulo = 44 // largura reservada para cada data do eixo
const traco = 4 // comprimento do traço e do vão das linhas verticais
const espessuraEntradas = 3 // a mais grossa fica atrás: se as linhas se cobrirem, as duas aparecem
const espessuraSaidas = 2
const opacidadeGrade = 0.4

interface GraficoLinhasProps {
  /** Um dia por posição, com entradas e saídas em centavos. */
  dias: Fluxo['dias']
  /** Totais do período, em reais. */
  entradas: number
  saidas: number
  oculto: boolean
}

/** Cada trecho é uma View fina, com a distância entre os pontos como largura, girada pelo ângulo. */
function Linha({ pontos, cor, espessura }: { pontos: Ponto[]; cor: string; espessura: number }) {
  return (
    <>
      {trechos(pontos).map((t, i) => {
        // As pontas redondas passam meia espessura de cada lado e tapam a emenda entre trechos.
        const largura = t.comprimento + espessura
        return (
          <View
            key={i}
            style={{
              position: 'absolute',
              left: t.x - largura / 2,
              top: t.y - espessura / 2,
              width: largura,
              height: espessura,
              borderRadius: espessura / 2,
              backgroundColor: cor,
              transform: [{ rotate: t.angulo.toFixed(5) + 'rad' }],
            }}
          />
        )
      })}
    </>
  )
}

export function GraficoLinhas({ dias, entradas, saidas, oculto }: GraficoLinhasProps) {
  const s = useTema()
  const [largura, medir] = useState(0)
  const altura = 1.5 * s.atalho.minHeight
  const cores = { entradas: s.texto.color, saidas: s.erro.color }
  const grafico = useMemo(() => {
    if (!largura) return undefined
    const pico = picoFluxo(dias)
    const serie = (valores: number[]) =>
      pontosSerie(valores, largura, altura, pico, espessuraEntradas)
    const pontosEntradas = serie(dias.map((d) => d.entrada))
    return {
      entradas: pontosEntradas,
      saidas: serie(dias.map((d) => d.saida)),
      marcas: marcasEixo(dias.length, largura, rotulo).map((i) => ({
        data: dia(dias[i].data).slice(0, 5),
        x: pontosEntradas[i].x,
      })),
    }
  }, [dias, largura, altura])
  return (
    <View style={s.grupo}>
      {!oculto && (
        // Para o leitor de tela o gráfico é uma imagem com o resumo em texto: datas, linhas e
        // traços ficam escondidos, e os trechos não são lidos um a um.
        <View
          accessible
          accessibilityRole="image"
          accessibilityLabel={resumoFluxo({ dias, entradas, saidas })}
          onLayout={(e: LayoutChangeEvent) => medir(Math.round(e.nativeEvent.layout.width))}
        >
          <View aria-hidden style={s.grupo}>
            <View style={{ height: s.detalhe.lineHeight }}>
              {grafico?.marcas.map(({ data, x }) => (
                <View
                  key={data}
                  style={{
                    position: 'absolute',
                    left: posicaoRotulo(x, largura, rotulo),
                    width: rotulo,
                    alignItems: 'center',
                  }}
                >
                  <Text style={s.detalhe}>{data}</Text>
                </View>
              ))}
            </View>
            <View style={{ height: altura }}>
              {grafico && (
                <>
                  <View style={[StyleSheet.absoluteFill, { opacity: opacidadeGrade }]}>
                    {grafico.marcas.map(({ data, x }) =>
                      tracos(altura, traco, traco).map((t) => (
                        <View
                          key={data + t.topo}
                          style={{
                            position: 'absolute',
                            left: x - 0.5,
                            top: t.topo,
                            width: 1,
                            height: t.altura,
                            backgroundColor: s.detalhe.color,
                          }}
                        />
                      )),
                    )}
                  </View>
                  <Linha
                    pontos={grafico.entradas}
                    cor={cores.entradas}
                    espessura={espessuraEntradas}
                  />
                  <Linha pontos={grafico.saidas} cor={cores.saidas} espessura={espessuraSaidas} />
                </>
              )}
            </View>
          </View>
        </View>
      )}
      <View style={s.faixa}>
        {[
          { nome: 'Entrada total', seta: '↙', valor: entradas, cor: cores.entradas },
          { nome: 'Saída total', seta: '↗', valor: saidas, cor: cores.saidas },
        ].map(({ nome, seta, valor, cor }) => (
          <View key={nome} style={[s.flex, { alignItems: 'center' }]}>
            <Text style={s.forte}>{nome}</Text>
            <View style={[s.faixa, { justifyContent: 'center' }]}>
              <Text aria-hidden style={[s.texto, { color: cor }]}>
                {seta}
              </Text>
              <Text style={s.texto}>{valorMonetario(valor, oculto)}</Text>
            </View>
          </View>
        ))}
      </View>
    </View>
  )
}
