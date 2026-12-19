import type { Lancamento } from '@ib/contratos/lancamentos'
import { useState } from 'react'
import { Pressable, Text, View } from 'react-native'
import { useTema, valorMonetario } from '../ui'
import { dia } from '../formatar'
import { agrupar, fechamentos, periodoExtenso, rotulo, totais, type Periodo } from './regras'

interface ListaProps {
  itens: Lancamento[]
  todos: Lancamento[]
  saldo: number
  oculto: boolean
  periodo: Periodo
  consolidado: boolean
  abrir: (i: Lancamento) => void
  exportar: (itens: Lancamento[], nome: string) => void
}
export function Lista({
  itens,
  todos,
  saldo,
  oculto,
  periodo,
  consolidado,
  abrir,
  exportar,
}: ListaProps) {
  const s = useTema()
  const [expandido, expandir] = useState('')
  const dinheiro = (valor: number) => valorMonetario(valor, oculto)
  const saldos = fechamentos(todos, saldo, periodo)
  const grupos = agrupar(
    consolidado ? itens.filter((i) => i.status === 'efetivado') : itens,
    periodo,
  )
  if (!grupos.length) return <Text style={s.detalhe}>Nenhuma movimentação encontrada.</Text>
  return (
    <View style={s.grupo}>
      {grupos.map(([chave, grupo]) => {
        const final = saldos.get(chave)
        const valor = final === undefined ? '' : dinheiro(final)
        const data = periodoExtenso(chave)
        const aberto = expandido === chave
        const { entradas, saidas } = totais(grupo)
        if (consolidado)
          return (
            <View key={chave} style={[s.resumo, s.inativo, s.grupo]}>
              <View style={s.faixa}>
                <Text style={[s.forte, s.flex]}>{data}</Text>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={'Baixar ' + data}
                  style={s.toque}
                  onPress={() => exportar(grupo, 'Fechamento ' + data + ' · ' + valor)}
                >
                  <Text style={s.icone}>⤓</Text>
                </Pressable>
              </View>
              <Pressable
                accessibilityLabel={'Saldo de fechamento ' + data + ', ' + valor}
                accessibilityState={{ expanded: aberto }}
                accessibilityRole="button"
                style={s.grupo}
                onPress={() => expandir(aberto ? '' : chave)}
              >
                <Text style={s.forte}>Saldo de fechamento</Text>
                <View style={s.faixa}>
                  <Text style={s.texto}>{valor}</Text>
                  <Text style={s.texto}>{aberto ? '⌃' : '⌄'}</Text>
                </View>
              </Pressable>
              {aberto && (
                <>
                  <Text style={s.texto}>Entradas {dinheiro(entradas)}</Text>
                  <Text style={s.texto}>Saídas {dinheiro(saidas)}</Text>
                </>
              )}
            </View>
          )
        return (
          <View key={chave} style={s.grupo}>
            <Text accessibilityRole="header" style={s.detalhe}>
              {dia(chave)}
              {valor ? ' · Fechamento ' + valor : ''}
            </Text>
            <View
              style={{
                borderLeftWidth: s.linha.borderBottomWidth,
                borderColor: s.linha.borderColor,
                paddingLeft: s.grupo.gap,
              }}
            >
              {grupo.map((i) => (
                <Pressable
                  key={i.id}
                  accessibilityRole="button"
                  accessibilityLabel={[rotulo(i), i.contraparte, dinheiro(i.valor)].join(', ')}
                  onPress={() => abrir(i)}
                  style={[s.faixa, { paddingVertical: s.grupo.gap }]}
                >
                  <Text style={[s.texto, { alignSelf: 'flex-start' }]}>
                    {i.valor < 0 ? '↗' : '↙'}
                  </Text>
                  <View style={s.flex}>
                    <Text style={s.forte}>{rotulo(i)}</Text>
                    <Text style={s.texto}>{i.contraparte}</Text>
                    <Text style={s.forte}>{dinheiro(i.valor)}</Text>
                  </View>
                  <View style={[s.toque, s.chip]}>
                    <Text style={s.titulo}>›</Text>
                  </View>
                </Pressable>
              ))}
            </View>
          </View>
        )
      })}
    </View>
  )
}
