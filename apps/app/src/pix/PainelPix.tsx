import { usePix } from './usePix'
import { useState, useEffect } from 'react'
import { router } from 'expo-router'
import { Platform, Pressable, Share, Text, View } from 'react-native'
import type { Lancamento } from '@ib/contratos/lancamentos'
import { cliente } from '../servicos/bff'
import {
  CartaoAtalho,
  FaixaAtalhos,
  ChipsPeriodo,
  CartaoResumo,
  LinhaLista,
  BotaoPrimario,
  BotaoSecundario,
  BottomSheet,
  useTema,
  valorMonetario,
  type Periodo,
} from '../ui'
import { Tela } from './AreaPix'
import { Busca } from './Transferir'
import { fluxo, limitePix } from './regras'
import { dia } from '../formatar'

function Chaves() {
  const { conta } = usePix()
  const s = useTema()
  const [aviso, informar] = useState('')
  async function acao(valor: string, copiar: boolean) {
    try {
      if (copiar) {
        if (Platform.OS !== 'web' || !navigator.clipboard) {
          informar('Selecione a chave para copiar.')
          return
        }
        await navigator.clipboard.writeText(valor)
        informar('Chave copiada.')
      } else if (Platform.OS === 'web' && !navigator.share) {
        informar('Copie a chave para compartilhar.')
      } else await Share.share({ message: valor })
    } catch {
      informar('Selecione a chave para copiar e compartilhar.')
    }
  }
  return (
    <View style={s.grupo}>
      {[
        ['CNPJ', conta.cnpj],
        ['E-mail', conta.id + '@example.com'],
        ['Celular', '(11) 90000-0000'],
      ].map(([tipo, valor]) => (
        <View key={tipo} style={[s.resumo, s.faixa]}>
          <View style={s.flex}>
            <Text style={s.forte}>{tipo}</Text>
            <Text selectable style={s.detalhe}>
              {valor}
            </Text>
          </View>
          {['Copiar', 'Compartilhar'].map((nome, i) => (
            <Pressable
              key={nome}
              accessibilityRole="button"
              accessibilityLabel={nome + ' ' + tipo}
              style={s.toque}
              onPress={() => acao(valor, i === 0)}
            >
              <Text style={s.icone}>{i ? '↗' : '⧉'}</Text>
            </Pressable>
          ))}
        </View>
      ))}
      {aviso && (
        <Text accessibilityRole="alert" style={s.detalhe}>
          {aviso}
        </Text>
      )}
    </View>
  )
}
function Estatisticas({ itens, resumo = false }: { itens: Lancamento[]; resumo?: boolean }) {
  const [periodo, mudar] = useState<Periodo>(7)
  const { oculto, agendados } = usePix()
  const s = useTema()
  const f = fluxo(itens, periodo)
  const pico = Math.max(1, ...f.dias.flatMap((d) => [d.entrada, d.saida]))
  return (
    <CartaoResumo titulo={resumo ? 'Resumo de transações' : 'Fluxo de caixa Pix'}>
      <ChipsPeriodo periodo={periodo} aoMudar={mudar} />
      {!resumo && (
        <>
          <View style={s.faixa}>
            <Text style={s.forte}>Saldo do período</Text>
            <Text style={s.forte}>{valorMonetario(f.saldo, oculto)}</Text>
          </View>
          {!oculto && (
            <View style={s.grupo}>
              <View style={{ flexDirection: 'row', height: s.atalho.minHeight }}>
                {f.dias.map((d) => (
                  <View
                    key={d.data}
                    accessible
                    accessibilityLabel={`${dia(d.data)}, entradas ${valorMonetario(d.entrada / 100, false)}, saídas ${valorMonetario(d.saida / 100, false)}`}
                    style={{
                      flex: 1,
                      flexDirection: 'row',
                      alignItems: 'flex-end',
                      borderBottomWidth: s.linha.borderBottomWidth,
                      borderColor: s.detalhe.color,
                    }}
                  >
                    <View
                      style={{
                        flex: 1,
                        backgroundColor: s.texto.color,
                        height: `${(100 * d.entrada) / pico}%`,
                      }}
                    />
                    <View
                      style={{
                        flex: 1,
                        backgroundColor: s.detalhe.color,
                        height: `${(100 * d.saida) / pico}%`,
                      }}
                    />
                  </View>
                ))}
              </View>
              <View style={s.faixa}>
                <Text style={s.detalhe}>{dia(f.dias[0].data)}</Text>
                <Text style={s.detalhe}>{dia(f.dias[periodo - 1].data)}</Text>
              </View>
            </View>
          )}
        </>
      )}
      <LinhaLista
        titulo={
          resumo
            ? f.recebidos === 1
              ? '1 Pix recebido'
              : f.recebidos + ' Pix recebidos'
            : '↙ Entradas'
        }
        valor={f.entradas}
        oculto={oculto}
      />
      <LinhaLista
        titulo={
          resumo ? (f.enviados === 1 ? '1 Pix enviado' : f.enviados + ' Pix enviados') : '↗ Saídas'
        }
        valor={f.saidas}
        oculto={oculto}
      />
      {resumo && (
        <LinhaLista
          titulo={agendados.length === 1 ? '1 Pix agendado' : agendados.length + ' Pix agendados'}
          valor={agendados.reduce((total, v) => total + v, 0)}
          oculto={oculto}
        />
      )}
    </CartaoResumo>
  )
}
export function PainelPix() {
  const { conta, oculto } = usePix()
  const [itens, carregar] = useState<Lancamento[]>()
  const [erro, falhou] = useState(false)
  const [tentativa, repetir] = useState(0)
  const [painel, abrir] = useState('')
  const s = useTema()
  useEffect(() => {
    let ativo = true
    cliente
      .movimentos(conta.id)
      .then((d) => {
        if (ativo) carregar(d)
      })
      .catch(() => {
        if (ativo) falhou(true)
      })
    return () => {
      ativo = false
    }
  }, [conta.id, tentativa])
  return (
    <Tela painel>
      <View>
        <FaixaAtalhos>
          {[
            ['↗', 'Enviar'],
            ['↙', 'Receber'],
            ['⟳', 'Pix automático'],
            ['⚿', 'Chaves'],
            ['☷', 'Limites'],
          ].map(([icone, rotulo]) => (
            <CartaoAtalho
              key={rotulo}
              icone={icone}
              rotulo={rotulo}
              aoTocar={() => (rotulo === 'Enviar' ? router.push('/transferir') : abrir(rotulo))}
            />
          ))}
        </FaixaAtalhos>
      </View>
      <Busca painel />
      {itens ? (
        <Estatisticas itens={itens} />
      ) : erro ? (
        <BotaoSecundario
          titulo="Tentar carregar lançamentos novamente"
          aoTocar={() => {
            falhou(false)
            repetir(tentativa + 1)
          }}
        />
      ) : (
        <Text style={s.detalhe}>Carregando lançamentos…</Text>
      )}
      <View style={s.grupo}>
        <Text style={s.titulo}>Minhas chaves</Text>
        <Chaves />
        <BotaoPrimario titulo="Ir para Minhas chaves" aoTocar={() => abrir('Chaves')} />
      </View>
      {itens && <Estatisticas itens={itens} resumo />}
      <View style={s.resumo}>
        <LinhaLista
          titulo="Aprovações pendentes"
          subtitulo="1 Pix aguarda aprovação"
          aoTocar={() => abrir('Aprovações')}
        />
      </View>
      <BottomSheet aberto={!!painel} titulo={painel} aoFechar={() => abrir('')}>
        {(painel === 'Chaves' || painel === 'Receber') && <Chaves />}
        {painel === 'Limites' && (
          <LinhaLista titulo="Por Pix simulado" valor={limitePix} oculto={oculto} />
        )}
        {painel === 'Pix automático' && <Text style={s.texto}>Nenhuma autorização ativa.</Text>}
        {painel === 'Aprovações' && (
          <LinhaLista
            titulo="Nova Rota"
            subtitulo="Aguardando aprovação"
            valor={325}
            oculto={oculto}
          />
        )}
      </BottomSheet>
    </Tela>
  )
}
