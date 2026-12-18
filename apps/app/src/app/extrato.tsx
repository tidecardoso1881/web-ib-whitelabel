import type { Lancamento } from '@ib/contratos/lancamentos'
import { router } from 'expo-router'
import { type ComponentRef, useEffect, useRef, useState } from 'react'
import { Pressable, ScrollView, Text, View } from 'react-native'
import { useSessao } from '../sessao'
import { cliente } from '../servicos/cliente'
import { FaixaDemo } from '../servicos/FaixaDemo'
import {
  BotaoPrimario,
  BotaoSecundario,
  BottomSheet,
  Cabecalho,
  Campo,
  LinhaLista,
  useTema,
} from '../ui'
import { abas, filtrar, relatorio, type Aba, type Periodo } from '../extrato/regras'
import { Detalhes } from '../extrato/Detalhes'
import { Lista } from '../extrato/Lista'
import { Saldos } from '../extrato/Saldos'
import { baixar } from '../extrato/baixar'

export default function Extrato() {
  const { conta } = useSessao()
  const s = useTema()
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null)
  const [dados, definir] = useState<Lancamento[] | 'erro' | 'carregando'>('carregando')
  const [tentativa, repetir] = useState(0)
  const [oculto, ocultar] = useState(false)
  const [busca, buscar] = useState('')
  const [aba, mudar] = useState<Aba>('Últimos')
  const [canal, filtrarCanal] = useState('')
  const [periodo, agrupar] = useState<Periodo>('Diário')
  const [consolidado, consolidar] = useState(false)
  const [painel, abrir] = useState('')
  const [item, selecionar] = useState<Lancamento>()
  const [erro, falhou] = useState(false)
  useEffect(() => {
    if (!conta) return
    let ativo = true
    cliente.movimentos(conta.id).then(
      (itens) => {
        if (ativo) definir(itens)
      },
      () => {
        if (ativo) definir('erro')
      },
    )
    return () => {
      ativo = false
    }
  }, [conta, tentativa])
  if (!conta) return null
  const todos = Array.isArray(dados) ? dados : []
  const itens = filtrar(todos, consolidado ? 'Últimos' : aba, busca, canal)
  const fechar = () => abrir('')
  async function exportar(lista: Lancamento[], nome: string) {
    falhou(false)
    try {
      await baixar(nome, relatorio(lista, oculto))
    } catch {
      falhou(true)
    }
  }
  function opcao(nome: string, ativa: boolean, acao: () => void, tab = false) {
    return (
      <Pressable
        key={nome}
        accessibilityRole="button"
        accessibilityLabel={nome}
        accessibilityState={{ selected: ativa }}
        onPress={acao}
        style={[
          s.toque,
          (tab || consolidado) && { flex: 1 },
          tab && {
            flex: 1,
            borderBottomColor: ativa ? s.texto.color : s.linha.borderColor,
            borderBottomWidth: ativa ? s.foco.borderWidth : s.linha.borderBottomWidth,
          },
        ]}
      >
        <View
          style={
            !tab && [
              s.chip,
              consolidado && { alignSelf: 'stretch', alignItems: 'center' },
              ativa && s.primario,
            ]
          }
        >
          <Text
            style={[
              s.detalhe,
              ativa && { fontWeight: '600', color: tab ? s.texto.color : s.inverso.color },
            ]}
          >
            {nome}
          </Text>
        </View>
      </Pressable>
    )
  }
  const lista = consolidado ? itens.filter((i) => i.status === 'efetivado') : itens
  return (
    <View style={s.tela}>
      <FaixaDemo />
      <ScrollView ref={scroll} keyboardShouldPersistTaps="handled">
        <Cabecalho
          empresa={conta.razaoSocial}
          conta={'Agência ' + conta.agencia + ' · Conta ' + conta.conta}
          saldo={conta.saldo}
          oculto={oculto}
          aoAlternar={() => ocultar(!oculto)}
          aoTrocar={() => abrir('Conta ativa')}
        />
        <View style={[s.pagina, { gap: s.resumo.gap, paddingTop: s.resumo.padding }]}>
          <View style={s.faixa}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Voltar ao início"
              onPress={() => router.back()}
              style={s.toque}
            >
              <Text style={s.icone}>‹</Text>
            </Pressable>
            <Text accessibilityRole="header" style={s.titulo}>
              Extrato
            </Text>
            <View style={s.toque} />
          </View>
          <View style={[s.faixa, { alignItems: 'flex-end' }]}>
            <View style={s.flex}>
              <Campo
                rotulo="Buscar"
                placeholder="Nome, tipo ou data"
                value={busca}
                onChangeText={buscar}
                style={[s.chip, { borderWidth: s.linha.borderBottomWidth }]}
              />
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Filtrar por canal"
              style={s.toque}
              onPress={() => abrir('Filtrar por canal')}
            >
              <Text style={s.forte}>{canal || 'Filtrar'}</Text>
            </Pressable>
          </View>
          <BotaoPrimario
            titulo="Exportar relatório"
            desabilitado={!lista.length}
            aoTocar={() => exportar(lista, 'Extrato')}
          />
          {erro && (
            <Text accessibilityRole="alert" style={s.erro}>
              Não foi possível exportar o relatório.
            </Text>
          )}
          <Saldos saldo={conta.saldo} oculto={oculto} />
          <View style={s.faixa}>
            {opcao('Movimentações', !consolidado, () => consolidar(false), true)}
            {opcao('Consolidado', consolidado, () => consolidar(true), true)}
          </View>
          {consolidado ? (
            <View style={s.faixa}>
              {(['Diário', 'Mensal'] as const).map((p) =>
                opcao(p, p === periodo, () => agrupar(p)),
              )}
            </View>
          ) : (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={s.faixa}
            >
              {abas.map((a) => opcao(a, a === aba, () => mudar(a)))}
            </ScrollView>
          )}
          {dados === 'carregando' ? (
            <Text style={s.detalhe}>Carregando…</Text>
          ) : dados === 'erro' ? (
            <>
              <Text accessibilityRole="alert" style={s.erro}>
                Não foi possível carregar as movimentações.
              </Text>
              <BotaoSecundario
                titulo="Tentar de novo"
                aoTocar={() => {
                  definir('carregando')
                  repetir(tentativa + 1)
                }}
              />
            </>
          ) : (
            <Lista
              itens={itens}
              todos={todos}
              saldo={conta.saldo}
              periodo={consolidado ? periodo : 'Diário'}
              oculto={oculto}
              consolidado={consolidado}
              abrir={selecionar}
              exportar={exportar}
            />
          )}
          <BotaoSecundario
            titulo="Voltar ao topo"
            aoTocar={() => scroll.current?.scrollTo({ y: 0 })}
          />
        </View>
      </ScrollView>
      <BottomSheet aberto={!!painel} titulo={painel} aoFechar={fechar}>
        {painel === 'Conta ativa' ? (
          <LinhaLista
            titulo={conta.razaoSocial}
            subtitulo={'Conta ' + conta.conta}
            valor={conta.saldo}
            oculto={oculto}
          />
        ) : (
          ['', ...new Set(todos.map((i) => i.canal))].map((c) => (
            <LinhaLista
              key={c}
              titulo={c || 'Todos os canais'}
              aoTocar={() => {
                filtrarCanal(c)
                fechar()
              }}
            />
          ))
        )}
      </BottomSheet>
      {item && (
        <Detalhes conta={conta} item={item} oculto={oculto} fechar={() => selecionar(undefined)} />
      )}
    </View>
  )
}
