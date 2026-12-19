import { useMemo, useState } from 'react'
import { StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native'
import { useTema, valorMonetario } from '../ui'
import { dia } from '../formatar'
import {
  amostrarCurva,
  marcasEixo,
  picoFluxo,
  pontosSerie,
  resumoFluxo,
  tracos,
  trechos,
  type Fluxo,
  type Ponto,
} from './regras'

// Medidas só do gráfico, em pontos. Cores e alturas de texto vêm do tema.
const rotulo = 44 // largura reservada para cada data do eixo; o gráfico deixa meia largura em cada ponta
const traco = 4 // comprimento do traço e do vão das linhas verticais
const espessuraEntradas = 2.5 // as entradas ficam à frente
const espessuraSaidas = 2
const ponto = 9 // diâmetro dos pontos de início das duas linhas
const opacidadeGrade = 0.4

interface GraficoLinhasProps {
  /** Um dia por posição, com entradas e saídas em centavos. */
  dias: Fluxo['dias']
  /** Totais do período, em reais. */
  entradas: number
  saidas: number
  oculto: boolean
}

/** A curva vira trechos curtos: cada um é uma View fina, com o comprimento como largura, girada. */
function Linha({ pontos, cor, espessura }: { pontos: Ponto[]; cor: string; espessura: number }) {
  return (
    <>
      {trechos(amostrarCurva(pontos)).map((t, i) => {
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
    const util = largura - rotulo
    if (util <= 0) return undefined
    const pico = picoFluxo(dias)
    const serie = (valores: number[]) =>
      pontosSerie(valores, util, altura, pico, ponto / 2).map((p) => ({
        ...p,
        x: p.x + rotulo / 2,
      }))
    const pontosEntradas = serie(dias.map((d) => d.entrada))
    return {
      entradas: pontosEntradas,
      saidas: serie(dias.map((d) => d.saida)),
      marcas: marcasEixo(dias.length, util, rotulo).map((i) => ({
        data: dia(dias[i].data).slice(0, 5),
        x: pontosEntradas[i].x,
      })),
    }
  }, [dias, largura, altura])
  const bola = (p: Ponto | undefined, cor: string) =>
    p && (
      <View
        style={{
          position: 'absolute',
          left: p.x - ponto / 2,
          top: p.y - ponto / 2,
          width: ponto,
          height: ponto,
          borderRadius: ponto / 2,
          backgroundColor: cor,
        }}
      />
    )
  return (
    <View style={s.grupo}>
      <View style={[s.faixa, { flexWrap: 'wrap' }]}>
        {[
          { nome: 'Entradas', seta: '↙', valor: entradas, cor: cores.entradas },
          { nome: 'Saídas', seta: '↗', valor: saidas, cor: cores.saidas },
        ].map(({ nome, seta, valor, cor }) => (
          <Text key={nome} style={s.forte}>
            {nome}:{' '}
            <Text aria-hidden style={{ color: cor }}>
              {seta}
            </Text>{' '}
            <Text style={s.texto}>{valorMonetario(valor, oculto)}</Text>
          </Text>
        ))}
      </View>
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
              {grafico?.marcas.map(({ data, x }, i) => (
                <View
                  key={data}
                  style={{
                    position: 'absolute',
                    left: x - rotulo / 2,
                    width: rotulo,
                    alignItems: 'center',
                  }}
                >
                  <Text
                    style={
                      i === 0 ? [s.detalhe, { color: s.texto.color, fontWeight: '600' }] : s.detalhe
                    }
                  >
                    {data}
                  </Text>
                </View>
              ))}
            </View>
            <View style={{ height: altura }}>
              {grafico && (
                <>
                  <View style={StyleSheet.absoluteFill}>
                    {grafico.marcas.map(({ data, x }, i) =>
                      tracos(altura, traco, traco).map((t) => (
                        <View
                          key={data + t.topo}
                          style={{
                            position: 'absolute',
                            left: x - (i === 0 ? 1 : 0.5),
                            top: t.topo,
                            width: i === 0 ? 2 : 1,
                            height: t.altura,
                            // A primeira linha vertical é a mais forte: marca o início do período.
                            backgroundColor: i === 0 ? s.texto.color : s.detalhe.color,
                            opacity: i === 0 ? 1 : opacidadeGrade,
                          }}
                        />
                      )),
                    )}
                  </View>
                  <Linha pontos={grafico.saidas} cor={cores.saidas} espessura={espessuraSaidas} />
                  <Linha
                    pontos={grafico.entradas}
                    cor={cores.entradas}
                    espessura={espessuraEntradas}
                  />
                  {bola(grafico.saidas[0], cores.saidas)}
                  {bola(grafico.entradas[0], cores.entradas)}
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
