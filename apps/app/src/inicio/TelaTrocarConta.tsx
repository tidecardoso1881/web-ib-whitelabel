import { router } from 'expo-router'
import { useEffect, useRef, useState } from 'react'
import { Pressable, ScrollView, Text, TextInput, View, type ScrollViewInstance } from 'react-native'
import type { ContaBancaria } from '@ib/contratos/contas'
import { avisosNovos } from '../servicos/resumos'
import { useSessao } from '../sessao'
import { BotaoSecundario, useTema, valorMonetario } from '../ui'
import { BotaoInicio } from './BotaoInicio'
import { CabecalhoInicio } from './CabecalhoInicio'
import { useEstilosInicio, u } from './estilos'
import {
  filtroDeContas,
  filtrarContas,
  filtrosAtivos,
  limparFiltro,
  mudarFiltro,
} from './filtroContas'
import { plural } from './formatos'
import { valoresOcultos } from './store'
import { useContas } from './useResumos'

interface CartaoContaProps {
  item: ContaBancaria
  atual: boolean
  oculto: boolean
  aoIr: () => void
}

function CartaoConta({ item, atual, oculto, aoIr }: CartaoContaProps) {
  const s = useTema()
  const e = useEstilosInicio()
  return (
    <View style={e.cartaoConta}>
      <Text style={s.forte}>{item.razaoSocial}</Text>
      <Text style={s.texto}>{item.cnpj}</Text>
      <Text style={s.detalhe}>
        {item.conta} | {item.categoria}
      </Text>
      <View style={e.saldoConta}>
        <Text style={[s.detalhe, s.inverso]}>{valorMonetario(item.saldo, oculto)}</Text>
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={
          atual
            ? `Conta atual, ${item.conta}`
            : `Ir para a conta ${item.conta}, ${item.razaoSocial}`
        }
        disabled={atual}
        onPress={aoIr}
        style={({ pressed }) => [s.botao, atual ? s.inativo : s.primario, pressed && s.pressionado]}
      >
        <Text style={[s.forte, !atual && s.inverso]}>
          {atual ? 'Conta atual' : 'Ir para a conta'}
        </Text>
      </Pressable>
    </View>
  )
}

function voltar() {
  if (router.canGoBack()) router.back()
  else router.replace('/inicio')
}

export function TelaTrocarConta() {
  const s = useTema()
  const e = useEstilosInicio()
  const { conta, definir } = useSessao()
  const oculto = valoresOcultos.usar()
  const filtro = filtroDeContas.usar()
  const { carga, tentarDeNovo } = useContas()
  const [foco, mudarFoco] = useState(false)
  const rolagem = useRef<ScrollViewInstance>(null)
  // O filtro só vale enquanto esta tela está aberta.
  useEffect(() => limparFiltro, [])
  if (!conta) return null

  const ativos = filtrosAtivos(filtro)
  const contas = carga.tipo === 'pronto' ? filtrarContas(carga.dados, filtro) : []
  const filtrando = ativos > 0 || filtro.busca.trim() !== ''
  function ir(escolhida: ContaBancaria) {
    definir(escolhida)
    voltar()
  }
  return (
    <View style={e.raiz}>
      <CabecalhoInicio
        conta={conta}
        avisos={avisosNovos}
        oculto={oculto}
        compacto
        aoAlternar={() => valoresOcultos.definir(!oculto)}
      />
      <ScrollView
        ref={rolagem}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[s.pagina, { paddingTop: 5 * u }, e.fimDaPagina]}
      >
        <View style={s.faixa}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Voltar"
            onPress={voltar}
            style={s.toque}
          >
            <Text style={s.icone}>‹</Text>
          </Pressable>
          <Text accessibilityRole="header" style={[s.titulo, e.tituloCentral]}>
            ⇄ Trocar de conta
          </Text>
          <View style={s.toque} />
        </View>
        <View style={e.busca}>
          <View style={[s.faixa, s.campo, e.campoBusca, foco && s.foco]}>
            <TextInput
              accessibilityLabel="Buscar por número da conta, cedente ou tipo de conta"
              placeholder="Nº da conta, cedente, tipo de conta"
              placeholderTextColor={s.detalhe.color}
              maxLength={120}
              value={filtro.busca}
              onChangeText={(busca) => mudarFiltro({ busca })}
              onFocus={() => mudarFoco(true)}
              onBlur={() => mudarFoco(false)}
              style={[s.texto, e.entradaBusca]}
            />
            <Text accessibilityElementsHidden importantForAccessibility="no" style={s.icone}>
              ⌕
            </Text>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={
              ativos
                ? `Filtrar contas, ${plural(ativos, 'filtro aplicado', 'filtros aplicados')}`
                : 'Filtrar contas'
            }
            onPress={() => router.push('/inicio/filtrar-contas')}
            style={s.toque}
          >
            <Text style={s.icone}>{ativos ? '▼' : '▽'}</Text>
          </Pressable>
        </View>
        {carga.tipo === 'carregando' && (
          <Text style={s.detalhe}>Buscando as contas do usuário.</Text>
        )}
        {carga.tipo === 'erro' && (
          <View style={s.grupo}>
            <Text accessibilityRole="alert" style={s.texto}>
              Não foi possível carregar as contas.
            </Text>
            <BotaoSecundario titulo="Tentar de novo" aoTocar={tentarDeNovo} />
          </View>
        )}
        {carga.tipo === 'pronto' && !contas.length && (
          <View style={s.grupo}>
            <Text accessibilityRole="alert" style={s.texto}>
              Nenhuma conta encontrada.
            </Text>
            {filtrando && <BotaoSecundario titulo="Limpar filtro" aoTocar={limparFiltro} />}
          </View>
        )}
        {contas.map((item) => (
          <CartaoConta
            key={item.id}
            item={item}
            atual={item.id === conta.id}
            oculto={oculto}
            aoIr={() => ir(item)}
          />
        ))}
        <BotaoSecundario
          titulo="Voltar ao topo"
          aoTocar={() => rolagem.current?.scrollTo({ y: 0, animated: true })}
        />
      </ScrollView>
      <BotaoInicio aoTocar={voltar} />
    </View>
  )
}
