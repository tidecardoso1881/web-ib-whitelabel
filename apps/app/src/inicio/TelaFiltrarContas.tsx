import { router } from 'expo-router'
import { useState } from 'react'
import { Pressable, ScrollView, Text, View } from 'react-native'
import { useSessao } from '../sessao'
import { BotaoPrimario, BotaoSecundario, useTema } from '../ui'
import { u, useEstilosInicio } from './estilos'
import {
  faixasDeSaldo,
  filtroDeContas,
  filtroVazio,
  mudarFiltro,
  opcoesDoFiltro,
  type FiltroContas,
} from './filtroContas'
import { useContas } from './useResumos'

type Campo = 'categoria' | 'cedente' | 'saldo'
const todos = { valor: '', rotulo: 'Todos' }

export function TelaFiltrarContas() {
  const s = useTema()
  const e = useEstilosInicio()
  const { conta } = useSessao()
  const { carga } = useContas()
  const [rascunho, mudar] = useState<FiltroContas>(filtroDeContas.ler)
  const [aberto, abrir] = useState<Campo | null>(null)
  if (!conta) return null

  const { categorias, cedentes } = opcoesDoFiltro(carga.tipo === 'pronto' ? carga.dados : [])
  const grupos: { campo: Campo; titulo: string; opcoes: { valor: string; rotulo: string }[] }[] = [
    {
      campo: 'categoria',
      titulo: 'Tipo de conta',
      opcoes: [todos, ...categorias.map((valor) => ({ valor, rotulo: valor }))],
    },
    {
      campo: 'cedente',
      titulo: 'Cedente',
      opcoes: [todos, ...cedentes.map((valor) => ({ valor, rotulo: valor }))],
    },
    { campo: 'saldo', titulo: 'Saldo', opcoes: faixasDeSaldo },
  ]
  const aplicar = () => {
    mudarFiltro({ categoria: rascunho.categoria, cedente: rascunho.cedente, saldo: rascunho.saldo })
    router.back()
  }
  const limpar = () => {
    const { categoria, cedente, saldo } = filtroVazio
    mudar((anterior) => ({ ...anterior, categoria, cedente, saldo }))
    mudarFiltro({ categoria, cedente, saldo })
    abrir(null)
  }
  return (
    <ScrollView contentContainerStyle={[s.pagina, { paddingTop: 5 * u }]}>
      <View style={s.faixa}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Voltar"
          onPress={() => router.back()}
          style={s.toque}
        >
          <Text style={s.icone}>‹</Text>
        </Pressable>
        <Text accessibilityRole="header" style={[s.titulo, s.flex]}>
          Filtrar
        </Text>
      </View>
      <View>
        {grupos.map(({ campo, titulo, opcoes }) => {
          const aberta = aberto === campo
          const escolhida =
            opcoes.find(({ valor }) => valor === rascunho[campo])?.rotulo ?? todos.rotulo
          return (
            <View key={campo}>
              <Pressable
                accessibilityRole="button"
                aria-expanded={aberta}
                accessibilityLabel={`${titulo}, ${escolhida}`}
                onPress={() => abrir(aberta ? null : campo)}
                style={[s.linha, s.faixa]}
              >
                <View style={s.flex}>
                  <Text style={s.forte}>{titulo}</Text>
                  <Text style={s.detalhe}>{escolhida}</Text>
                </View>
                <Text style={s.icone}>{aberta ? '▴' : '▾'}</Text>
              </Pressable>
              {aberta && (
                <View accessibilityRole="radiogroup" accessibilityLabel={titulo}>
                  {opcoes.map(({ valor, rotulo }) => {
                    const marcada = rascunho[campo] === valor
                    return (
                      <Pressable
                        key={valor || 'todos'}
                        accessibilityRole="radio"
                        aria-checked={marcada}
                        accessibilityLabel={rotulo}
                        onPress={() => mudar((anterior) => ({ ...anterior, [campo]: valor }))}
                        style={e.opcao}
                      >
                        <View style={e.marcador}>
                          {marcada && <View style={e.marcadorCheio} />}
                        </View>
                        <Text style={[s.texto, s.flex]}>{rotulo}</Text>
                      </Pressable>
                    )
                  })}
                </View>
              )}
            </View>
          )
        })}
      </View>
      <View style={s.grupo}>
        <BotaoPrimario titulo="Filtrar" aoTocar={aplicar} />
        <BotaoSecundario titulo="Limpar filtro" aoTocar={limpar} />
      </View>
    </ScrollView>
  )
}
