import { useState, useEffect } from 'react'
import { View, Text } from 'react-native'
import type { Lancamento } from '@ib/contratos/lancamentos'
import { cliente } from './servicos/cliente'
import { porDia, reais } from './formatar'
import { useTema } from './tema'
import { Botao } from './Botao'
interface MovimentosProps {
  conta: string
  resumo?: boolean
}
export function Movimentos({ conta, resumo }: MovimentosProps) {
  const s = useTema()
  const [dados, definir] = useState<Lancamento[] | 'erro' | 'carregando'>('carregando')
  const [tentativa, repetir] = useState(0)
  useEffect(() => {
    let ativo = true
    cliente.movimentos(conta, resumo).then(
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
  }, [conta, resumo, tentativa])
  if (dados === 'erro')
    return (
      <View>
        <Text accessibilityRole="alert" style={s.texto}>
          Não foi possível carregar as movimentações.
        </Text>
        <Botao
          link
          titulo="Tentar de novo"
          aoTocar={() => {
            definir('carregando')
            repetir(tentativa + 1)
          }}
        />
      </View>
    )
  if (dados === 'carregando') return <Text style={s.detalhe}>Carregando…</Text>
  if (!dados.length) return <Text style={s.detalhe}>Nenhuma movimentação.</Text>
  return (
    <View>
      {porDia(dados).map(({ title, data }) => (
        <View key={title}>
          {!resumo && (
            <Text accessibilityRole="header" style={[s.secao, s.data]}>
              {title}
            </Text>
          )}
          {data.map((item) => (
            <View key={item.id} style={[s.faixa, s.linha]}>
              <View style={s.flex}>
                <Text style={s.texto}>{item.tipo}</Text>
                <Text style={s.detalhe}>{item.contraparte}</Text>
              </View>
              <View>
                <Text style={s.texto}>{reais(item.valor)}</Text>
                {resumo && <Text style={s.detalhe}>{title}</Text>}
              </View>
            </View>
          ))}
        </View>
      ))}
    </View>
  )
}
