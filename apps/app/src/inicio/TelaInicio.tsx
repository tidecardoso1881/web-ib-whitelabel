import { router } from 'expo-router'
import { useState } from 'react'
import { ScrollView, Text, View } from 'react-native'
import type { ContaBancaria } from '@ib/contratos/contas'
import { useSessao } from '../sessao'
import {
  BotaoAtalhos,
  BotaoPrimario,
  BotaoSecundario,
  CartaoAtalho,
  FaixaAtalhos,
  useTema,
  type Periodo,
} from '../ui'
import { Autenticacao } from './Autenticacao'
import { BannerCartao } from './BannerCartao'
import { CabecalhoInicio } from './CabecalhoInicio'
import { Esqueleto } from './Esqueleto'
import { LinhaAcao } from './LinhaAcao'
import { PaineisInicio } from './PaineisInicio'
import { ResumoCobranca } from './ResumoCobranca'
import { ResumoTransacoes } from './ResumoTransacoes'
import { atalhos, type Painel } from './atalhos'
import { useEstilosInicio } from './estilos'
import { plural } from './formatos'
import { valoresOcultos } from './store'
import { useResumos } from './useResumos'

export function TelaInicio() {
  const { conta } = useSessao()
  // A key recarrega os resumos (e mostra o esqueleto) quando o usuário troca de conta.
  return conta ? <Inicio key={conta.id} conta={conta} /> : null
}

function Inicio({ conta }: { conta: ContaBancaria }) {
  const s = useTema()
  const e = useEstilosInicio()
  const { definir } = useSessao()
  const oculto = valoresOcultos.usar()
  const { carga, tentarDeNovo } = useResumos(conta.id)
  const [compacto, mudarCompacto] = useState(false)
  const [periodoTransacoes, mudarPeriodoTransacoes] = useState<Periodo>(7)
  const [periodoCobranca, mudarPeriodoCobranca] = useState<Periodo>(7)
  const [painel, abrir] = useState<Painel>(null)
  const sair = () => definir(null)

  if (carga.tipo === 'carregando') return <Esqueleto />
  if (carga.tipo === 'erro')
    return (
      <View style={[s.pagina, s.grupo]}>
        <Text accessibilityRole="alert" style={s.texto}>
          Não foi possível carregar o início.
        </Text>
        <BotaoPrimario titulo="Tentar de novo" aoTocar={tentarDeNovo} />
        <BotaoSecundario titulo="Sair" aoTocar={sair} />
      </View>
    )

  const { transacoes, cobranca, aprovacoes, avisos } = carga.dados
  const avisar = (titulo: string) => abrir({ tipo: 'aviso', titulo })
  function escolherAtalho(rotulo: string) {
    if (rotulo !== 'Extrato') return avisar(rotulo)
    abrir(null)
    router.push('/extrato')
  }
  return (
    <View style={e.raiz}>
      <CabecalhoInicio
        conta={conta}
        avisos={avisos}
        oculto={oculto}
        compacto={compacto}
        aoAlternar={() => valoresOcultos.definir(!oculto)}
        aoTrocar={() => router.push('/inicio/trocar-conta')}
        aoVerExtrato={() => router.push('/extrato')}
      />
      <ScrollView
        scrollEventThrottle={32}
        onScroll={({ nativeEvent }) => {
          const rolagem = nativeEvent.contentOffset.y
          // Limites diferentes para entrar e sair do modo compacto evitam o cabeçalho tremer.
          mudarCompacto((atual) => (atual ? rolagem > 8 : rolagem > 48))
        }}
        contentContainerStyle={[s.pagina, e.fimDaPagina]}
      >
        <Text accessibilityRole="header" style={e.somenteLeitor}>
          Início
        </Text>
        <View style={e.sangria}>
          <FaixaAtalhos>
            {atalhos.map(({ icone, rotulo }) => (
              <CartaoAtalho
                key={rotulo}
                icone={icone}
                rotulo={rotulo}
                aoTocar={() => escolherAtalho(rotulo)}
              />
            ))}
          </FaixaAtalhos>
        </View>
        <ResumoTransacoes
          dados={transacoes}
          periodo={periodoTransacoes}
          oculto={oculto}
          aoMudarPeriodo={mudarPeriodoTransacoes}
          aoAbrirAgendadas={avisar}
        />
        <Autenticacao
          aoAbrirToken={() => abrir({ tipo: 'token' })}
          aoAbrirQr={() => router.push('/inicio/qr-code')}
        />
        <BannerCartao aoPedir={() => avisar('Cartão de débito')} />
        <ResumoCobranca
          dados={cobranca[periodoCobranca]}
          periodo={periodoCobranca}
          oculto={oculto}
          aoMudarPeriodo={mudarPeriodoCobranca}
        />
        <View style={s.grupo}>
          <LinhaAcao
            icone="✓"
            titulo="Aprovações"
            detalhe={`Você tem ${plural(aprovacoes, 'aprovação pendente', 'aprovações pendentes')}`}
            aoTocar={() => avisar('Aprovações')}
          />
          <LinhaAcao
            icone="?"
            titulo="Ajuda"
            detalhe="Tire todas as suas dúvidas aqui"
            aoTocar={() => avisar('Ajuda')}
          />
        </View>
        <BotaoSecundario titulo="Sair" aoTocar={sair} />
      </ScrollView>
      <BotaoAtalhos aoTocar={() => abrir({ tipo: 'atalhos' })} />
      <PaineisInicio
        painel={painel}
        aoFechar={() => abrir(null)}
        aoEscolherAtalho={escolherAtalho}
      />
    </View>
  )
}
