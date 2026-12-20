import { useState } from 'react'
import { ScrollView, Text, View } from 'react-native'
import {
  useTema,
  Cabecalho,
  CartaoAtalho,
  FaixaAtalhos,
  ChipsPeriodo,
  type Periodo,
  CartaoResumo,
  LinhaLista,
  Campo,
  BotaoPrimario,
  BotaoSecundario,
  BotaoAtalhos,
  BottomSheet,
} from './index'

const contas = [
  { empresa: 'Atlas', conta: 'Agência 0001 · Conta 12345-6', saldo: 32450.6 },
  { empresa: 'Nova Rota', conta: 'Agência 0001 · Conta 45678-9', saldo: 18620 },
]
const atalhos = [
  ['❖', 'Pix'],
  ['⇄', 'Transferir'],
  ['▥', 'Pagar'],
  ['◎', 'Cobrar'],
]
export function Componentes() {
  const s = useTema()
  const [oculto, ocultar] = useState(false)
  const [conta, trocar] = useState(contas[0])
  const [periodo, mudar] = useState<Periodo>(7)
  const [painel, abrir] = useState('')
  const [nome, editar] = useState('')
  const fechar = () => abrir('')
  return (
    <View style={s.tela}>
      <ScrollView style={s.areaComAtalhos} keyboardShouldPersistTaps="handled">
        <Cabecalho
          {...conta}
          oculto={oculto}
          aoAlternar={() => ocultar(!oculto)}
          aoTrocar={() => abrir('Trocar de conta')}
          aoVerExtrato={() => abrir('Extrato')}
        />
        <View>
          <FaixaAtalhos>
            {atalhos.map(([icone, rotulo]) => (
              <CartaoAtalho
                key={rotulo}
                icone={icone}
                rotulo={rotulo}
                aoTocar={() => abrir(rotulo)}
              />
            ))}
          </FaixaAtalhos>
        </View>
        <View style={[s.pagina, s.grupo]}>
          <CartaoResumo titulo="Resumo de transações">
            <ChipsPeriodo periodo={periodo} aoMudar={mudar} />
            <LinhaLista
              titulo="Entradas"
              subtitulo={`Últimos ${periodo} dias`}
              valor={2148.3}
              oculto={oculto}
              aoTocar={() => abrir('Entradas')}
            />
            <LinhaLista
              titulo="Saídas"
              subtitulo="Ateliê Verde"
              valor={-890}
              oculto={oculto}
              aoTocar={() => abrir('Saídas')}
            />
          </CartaoResumo>
          <Campo rotulo="Nome" placeholder="Marina Duarte" value={nome} onChangeText={editar} />
          <View style={s.faixa}>
            <View style={s.flex}>
              <BotaoSecundario titulo="Limpar" aoTocar={() => editar('')} />
            </View>
            <View style={s.flex}>
              <BotaoPrimario titulo="Continuar" aoTocar={() => abrir('Confirmar nome')} />
            </View>
          </View>
        </View>
      </ScrollView>
      <BotaoAtalhos aoTocar={() => abrir('Atalhos')} />
      <BottomSheet aberto={!!painel} titulo={painel} aoFechar={fechar}>
        {painel === 'Trocar de conta' ? (
          contas.map((c) => (
            <LinhaLista
              key={c.conta}
              titulo={c.empresa}
              subtitulo={c.conta}
              valor={c.saldo}
              oculto={oculto}
              aoTocar={() => {
                trocar(c)
                fechar()
              }}
            />
          ))
        ) : painel === 'Atalhos' ? (
          atalhos.map(([, titulo]) => (
            <LinhaLista key={titulo} titulo={titulo} aoTocar={() => abrir(titulo)} />
          ))
        ) : (
          <Text style={s.texto}>
            {painel === 'Confirmar nome'
              ? nome || 'Marina Duarte'
              : 'Exemplo de componente da conta de demonstração.'}
          </Text>
        )}
        <BotaoSecundario titulo="Voltar" aoTocar={fechar} />
      </BottomSheet>
    </View>
  )
}
