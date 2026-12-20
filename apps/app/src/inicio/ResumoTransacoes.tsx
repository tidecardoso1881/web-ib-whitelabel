import { useRef, useState } from 'react'
import {
  Pressable,
  ScrollView,
  Text,
  useWindowDimensions,
  View,
  type ScrollViewInstance,
} from 'react-native'
import type { ResumosInicio } from '../servicos/resumos'
import type { Periodo } from '../ui/ChipsPeriodo'
import { useTema } from '../ui/tema'
import { valorMonetario } from '../ui/valor'
import { AnelEntradas } from './AnelEntradas'
import { ChipsCompactos } from './ChipsCompactos'
import { larguraMaxima, margemDaPagina, u, useEstilosInicio } from './estilos'
import { plural, proporcao } from './formatos'

const abas = [
  {
    chave: 'realizadas',
    titulo: 'Transações realizadas',
    icone: '⇄',
    agendada: ['transação agendada', 'transações agendadas'],
  },
  { chave: 'pix', titulo: 'Pix', icone: '❖', agendada: ['Pix agendado', 'Pix agendados'] },
] as const

interface ResumoTransacoesProps {
  dados: ResumosInicio['transacoes']
  periodo: Periodo
  oculto: boolean
  aoMudarPeriodo: (periodo: Periodo) => void
  aoAbrirAgendadas: (titulo: string) => void
}

export function ResumoTransacoes({
  dados,
  periodo,
  oculto,
  aoMudarPeriodo,
  aoAbrirAgendadas,
}: ResumoTransacoesProps) {
  const s = useTema()
  const e = useEstilosInicio()
  const { width } = useWindowDimensions()
  const faixa = useRef<ScrollViewInstance>(null)
  const [aba, mudarAba] = useState(0)
  const espaco = 4 * u
  // O cartão deixa uma faixa de 12 unidades à direita, onde o título e o começo do próximo aparecem.
  const largura = Math.round(Math.min(width, larguraMaxima) - margemDaPagina - 12 * u)
  return (
    <View style={s.grupo}>
      <Text accessibilityRole="header" style={s.titulo}>
        Resumo de transações
      </Text>
      <ScrollView
        ref={faixa}
        horizontal
        showsHorizontalScrollIndicator={false}
        snapToInterval={largura + espaco}
        decelerationRate="fast"
        scrollEventThrottle={32}
        onScroll={({ nativeEvent }) =>
          mudarAba(
            Math.min(abas.length - 1, Math.round(nativeEvent.contentOffset.x / (largura + espaco))),
          )
        }
        style={e.sangria}
        contentContainerStyle={{ paddingHorizontal: margemDaPagina, gap: espaco }}
      >
        {abas.map(({ chave, titulo, icone, agendada }, posicao) => {
          const { entradas, saidas, agendadas } = dados[periodo][chave]
          const valor = valorMonetario(entradas, oculto)
          const textoAgendadas = plural(agendadas.quantidade, agendada[0], agendada[1])
          const mostrar = () =>
            faixa.current?.scrollTo({ x: posicao * (largura + espaco), animated: true })
          return (
            <View key={chave} style={[s.grupo, { width: largura }]}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={aba === posicao ? `${titulo}, aba atual` : `Ver ${titulo}`}
                onPress={mostrar}
                style={e.rotuloAba}
              >
                <Text style={aba === posicao ? e.abaAtiva : e.abaInativa}>{titulo}</Text>
              </Pressable>
              <View style={e.cartaoGrafico}>
                <ChipsCompactos periodo={periodo} contexto={titulo} aoMudar={aoMudarPeriodo} />
                <AnelEntradas
                  fracao={proporcao(entradas, saidas)}
                  titulo="Entradas"
                  valor={valor}
                  descricao={
                    oculto
                      ? `${titulo}: valores ocultos`
                      : `${titulo} nos últimos ${periodo} dias: entradas de ${valor}, ${Math.round(proporcao(entradas, saidas) * 100)}% do movimento`
                  }
                />
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`${textoAgendadas}, ${valorMonetario(agendadas.valor, oculto)}`}
                onPress={() =>
                  aoAbrirAgendadas(agendada[1].charAt(0).toUpperCase() + agendada[1].slice(1))
                }
                style={e.agendadas}
              >
                <Text style={s.icone}>{icone}</Text>
                <View style={s.flex}>
                  <Text style={s.forte}>{textoAgendadas}</Text>
                  <Text style={s.detalhe}>{valorMonetario(agendadas.valor, oculto)}</Text>
                </View>
                <View style={e.redondo}>
                  <Text style={s.forte}>›</Text>
                </View>
              </Pressable>
            </View>
          )
        })}
      </ScrollView>
    </View>
  )
}
