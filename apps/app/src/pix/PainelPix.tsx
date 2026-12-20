import { usePix } from './usePix'
import { useState, useEffect } from 'react'
import { router } from 'expo-router'
import { Platform, Share, Text, View } from 'react-native'
import type { Lancamento } from '@ib/contratos/lancamentos'
import { cliente } from '../servicos/cliente'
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
import { GraficoLinhas } from './GraficoLinhas'
import { BotaoIcone, IconeAprovacao, IconeCompartilhar, IconeCopiar } from './IconesPix'
import { fluxo, saldoLiquido } from './regras'

/** Aprovações do Pix que esperam resposta: a mesma que o painel de Aprovações lista. */
const pendentes = 1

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
        // Filete vertical na cor de destaque à esquerda, e os dois botões redondos à direita.
        <View key={tipo} style={[s.resumo, s.faixa, { padding: 0, overflow: 'hidden', gap: 0 }]}>
          <View
            style={{ alignSelf: 'stretch', width: 4, backgroundColor: s.primario.backgroundColor }}
          />
          <View style={[s.flex, { padding: 12 }]}>
            <Text style={s.forte}>{tipo}</Text>
            <Text selectable style={s.detalhe}>
              {valor}
            </Text>
          </View>
          <View style={[s.faixa, { paddingRight: 12 }]}>
            {['Copiar', 'Compartilhar'].map((nome, i) => (
              <BotaoIcone
                key={nome}
                rotulo={nome + ' ' + tipo}
                aoTocar={() => acao(valor, i === 0)}
              >
                {i ? <IconeCompartilhar /> : <IconeCopiar />}
              </BotaoIcone>
            ))}
          </View>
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
  const saldo = saldoLiquido(f.entradas, f.saidas)
  return (
    <CartaoResumo
      solto
      titulo={resumo ? 'Resumo de transações' : 'Fluxo de caixa Pix'}
      lateral={
        resumo ? undefined : (
          // Saldo líquido do período (entradas menos saídas) ao lado do título.
          <View style={[s.faixa, { gap: 4 }]}>
            <Text aria-hidden style={s.forte}>
              ↑↓
            </Text>
            <Text style={s.texto}>{valorMonetario(saldo, oculto)}</Text>
          </View>
        )
      }
    >
      <ChipsPeriodo periodo={periodo} aoMudar={mudar} />
      {resumo ? (
        // Um bloco único de fundo cinza claro, com três linhas compactas e sem divisórias.
        <View style={[s.chip, { borderRadius: 8, paddingHorizontal: 16, paddingVertical: 8 }]}>
          <LinhaLista
            compacta
            titulo={f.recebidos === 1 ? '1 Pix recebido' : f.recebidos + ' Pix recebidos'}
            valor={f.entradas}
            oculto={oculto}
          />
          <LinhaLista
            compacta
            titulo={f.enviados === 1 ? '1 Pix enviado' : f.enviados + ' Pix enviados'}
            valor={f.saidas}
            oculto={oculto}
          />
          <LinhaLista
            compacta
            titulo={agendados.length === 1 ? '1 Pix agendado' : agendados.length + ' Pix agendados'}
            valor={agendados.reduce((total, v) => total + v, 0)}
            oculto={oculto}
          />
        </View>
      ) : (
        <GraficoLinhas dias={f.dias} entradas={f.entradas} saidas={f.saidas} oculto={oculto} />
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
  }, [conta.id, conta.saldo, tentativa])
  return (
    <>
      <Tela painel>
        {/* A faixa vai até a borda da tela (anula a margem da página) e o nome com espaço quebra em
          duas linhas: assim "Pix automático" aparece inteiro em 375 pt, sem ficar cortado. */}
        <View style={{ marginHorizontal: -s.pagina.paddingHorizontal }}>
          <FaixaAtalhos juntos>
            {[
              ['↗', 'Enviar'],
              ['↙', 'Receber'],
              ['⟳', 'Pix automático'],
              ['⚿', 'Chaves'],
              ['☷', 'Limites'],
            ].map(([icone, rotulo]) => (
              <CartaoAtalho
                quadrado
                key={rotulo}
                icone={icone}
                rotulo={rotulo.replace(' ', '\n')}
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
        <View style={[s.resumo, { paddingVertical: 8 }]}>
          <LinhaLista
            compacta
            icone={<IconeAprovacao />}
            setaEmCirculo
            titulo="Aprovações"
            subtitulo={`Você tem ${pendentes} ${pendentes === 1 ? 'aprovação pendente' : 'aprovações pendentes'} na categoria Pix`}
            aoTocar={() => abrir('Aprovações')}
          />
        </View>
        <BottomSheet aberto={!!painel} titulo={painel} aoFechar={() => abrir('')}>
          {(painel === 'Chaves' || painel === 'Receber') && <Chaves />}
          {(painel === 'Limites' || painel === 'Pix automático') && (
            <Text style={s.texto}>Em breve</Text>
          )}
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
    </>
  )
}
