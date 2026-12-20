import { useEffect, useState } from 'react'
import { Text, View } from 'react-native'
import { duracaoDoToken, tokenDemo } from '../servicos/resumos'
import { BotaoSecundario } from '../ui/BotaoSecundario'
import { BottomSheet } from '../ui/BottomSheet'
import { LinhaLista } from '../ui/LinhaLista'
import { useTema } from '../ui/tema'
import { atalhos, type Painel } from './atalhos'
import { useEstilosInicio } from './estilos'

function ConteudoToken() {
  const s = useTema()
  const e = useEstilosInicio()
  const [agora, atualizar] = useState(Date.now)
  useEffect(() => {
    const relogio = setInterval(() => atualizar(Date.now()), 1000)
    return () => clearInterval(relogio)
  }, [])
  const { codigo, restante } = tokenDemo(agora)
  return (
    <>
      <Text style={s.texto}>
        Para concluir sua solicitação com segurança, insira o código de validação abaixo:
      </Text>
      <View
        accessible
        accessibilityLabel={`Código de validação ${codigo.split('').join(' ')}`}
        style={e.digitos}
      >
        {codigo.split('').map((digito, posicao) => (
          <Text key={posicao} style={e.digito}>
            {digito}
          </Text>
        ))}
      </View>
      <View
        accessibilityRole="progressbar"
        accessibilityLabel="Validade do código"
        aria-valuemin={0}
        aria-valuemax={duracaoDoToken}
        aria-valuenow={restante}
        aria-valuetext={`${restante} segundos`}
        style={e.barra}
      >
        <View style={[e.barraCheia, { width: `${(restante / duracaoDoToken) * 100}%` }]} />
      </View>
      <Text style={[s.detalhe, e.centro]}>Expira em {restante} s e é renovado em seguida.</Text>
      <Text style={[s.forte, e.centro]}>Atenção</Text>
      <Text style={[s.detalhe, e.centro]}>
        Não solicitamos o token por telefone, e-mail ou SMS. Nunca compartilhe seu token com
        terceiros.
      </Text>
      <Text style={[s.detalhe, e.centro]}>
        Código de demonstração: não vale para operações reais.
      </Text>
    </>
  )
}

function Aviso({ aoFechar }: { aoFechar: () => void }) {
  const s = useTema()
  return (
    <>
      <Text style={s.texto}>
        Esta função ainda não está na conta de demonstração. Por enquanto, você pode ver o início, o
        extrato e trocar de conta.
      </Text>
      <BotaoSecundario titulo="Entendi" aoTocar={aoFechar} />
    </>
  )
}

interface PaineisInicioProps {
  painel: Painel
  aoFechar: () => void
  aoEscolherAtalho: (rotulo: string) => void
}

/** Um só bottom sheet para o Token, a lista de atalhos e o aviso das funções que ainda não existem. */
export function PaineisInicio({ painel, aoFechar, aoEscolherAtalho }: PaineisInicioProps) {
  const titulo =
    painel?.tipo === 'token' ? 'Token' : painel?.tipo === 'aviso' ? painel.titulo : 'Atalhos'
  return (
    <BottomSheet aberto={!!painel} titulo={titulo} aoFechar={aoFechar}>
      {painel?.tipo === 'token' && <ConteudoToken />}
      {painel?.tipo === 'aviso' && <Aviso aoFechar={aoFechar} />}
      {painel?.tipo === 'atalhos' &&
        atalhos.map(({ rotulo }) => (
          <LinhaLista key={rotulo} titulo={rotulo} aoTocar={() => aoEscolherAtalho(rotulo)} />
        ))}
    </BottomSheet>
  )
}
