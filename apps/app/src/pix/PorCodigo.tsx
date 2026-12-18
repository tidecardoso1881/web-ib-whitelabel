import { usePix } from './usePix'
import { useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { Text, View } from 'react-native'
import { dia } from '../formatar'
import { useTema, Campo, BotaoSecundario, BotaoPrimario, LinhaLista } from '../ui'
import { Tela } from './AreaPix'
import { codigo, hoje, deslocar, dataPagamento } from './regras'
import { Finalizar } from './Pagamento'
export function PorCodigo() {
  const { qr } = useLocalSearchParams()
  const { oculto } = usePix()
  const s = useTema()
  const [texto, editar] = useState(qr === '1' ? codigo : '')
  const inicio = hoje()
  const fim = deslocar(inicio, 7)
  const [vencimento, alternar] = useState(false)
  const [data, mudar] = useState(dia(inicio))
  const quando = vencimento ? fim : dataPagamento(data, inicio, fim)
  const valido = texto.trim() === codigo
  return (
    <Tela>
      <Text style={s.titulo}>Transferência Pix</Text>
      <Campo
        rotulo="Código QR Code"
        multiline
        placeholder="Cole o código de demonstração"
        value={texto}
        onChangeText={editar}
        erro={texto && !valido ? 'Use o código de demonstração.' : undefined}
      />
      {!valido ? (
        <BotaoSecundario titulo="Usar código de demonstração" aoTocar={() => editar(codigo)} />
      ) : (
        <>
          <View style={s.grupo}>
            <Text style={s.detalhe}>Título de demonstração</Text>
            <LinhaLista titulo="Beneficiário" subtitulo="Ateliê Verde" />
            <LinhaLista titulo="Data de vencimento" subtitulo={dia(fim)} />
            {[
              ['Valor do título', 1250],
              ['Multa', 0],
              ['Juros de mora', 0],
              ['Abatimento', 50],
              ['Valor a pagar', 1200],
            ].map(([titulo, valor]) => (
              <LinhaLista
                key={titulo}
                titulo={String(titulo)}
                valor={Number(valor)}
                oculto={oculto}
              />
            ))}
          </View>
          <View style={s.grupo}>
            <Text style={s.forte}>Pagar quando</Text>
            <View style={s.faixa}>
              {['Escolher data', 'No vencimento'].map((titulo, i) => {
                const Botao = vencimento === (i === 1) ? BotaoPrimario : BotaoSecundario
                return (
                  <View style={s.flex} key={titulo}>
                    <Botao titulo={titulo} aoTocar={() => alternar(i === 1)} />
                  </View>
                )
              })}
            </View>
            {!vencimento && (
              <Campo
                rotulo="Data de pagamento"
                value={data}
                onChangeText={mudar}
                maxLength={10}
                erro={!quando ? 'Escolha uma data entre hoje e o vencimento.' : undefined}
              />
            )}
          </View>
          <Finalizar
            alvo={{ nome: 'Ateliê Verde', canal: 'Pix', chave: codigo }}
            data={quando}
            inicial="1200,00"
          />
        </>
      )}
    </Tela>
  )
}
