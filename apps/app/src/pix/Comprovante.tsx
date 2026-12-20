import { useState } from 'react'
import { Modal, ScrollView, Share, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { marca, useTema, valorMonetario, BotaoPrimario, BotaoSecundario, LinhaLista } from '../ui'
import { usePix } from './usePix'
import type { Contato } from './regras'
import { dia } from '../formatar'
import { modoDemo } from '../servicos/cliente'
interface ComprovanteProps {
  alvo: Contato
  data: string
  valor: number
  id: string
  resultado: string
  fechar: () => void
}
export function Comprovante({ alvo, data, valor, id, resultado, fechar }: ComprovanteProps) {
  const { conta, oculto, escolher } = usePix()
  const [erro, falhou] = useState(false)
  const s = useTema()
  const titulo = 'Comprovante de transferência'
  const dinheiro = valorMonetario(valor, oculto)
  const pagador = conta.razaoSocial + ' · Agência ' + conta.agencia + ' · Conta ' + conta.conta
  async function compartilhar() {
    try {
      await Share.share({
        title: titulo,
        message: [
          marca.name + ' · Demonstração',
          titulo,
          resultado,
          dinheiro,
          dia(data),
          'Recebedor ' + alvo.nome,
          alvo.chave,
          'Pagador ' + pagador,
          'Identificador ' + id,
        ].join('\n'),
      })
    } catch {
      falhou(true)
    }
  }
  return (
    <Modal visible onRequestClose={fechar}>
      <SafeAreaView style={s.tela}>
        <ScrollView contentContainerStyle={s.pagina}>
          <Text accessibilityRole="header" style={s.titulo}>
            {titulo}
          </Text>
          <Text style={[s.forte, s.chip]}>✓ {resultado}</Text>
          <View style={s.grupo}>
            <Text style={s.titulo}>Valor {dinheiro}</Text>
            <Text style={s.texto}>Data do pagamento · {dia(data)}</Text>
          </View>
          <View style={[s.resumo, s.inativo]}>
            <LinhaLista titulo="Recebedor" subtitulo={alvo.nome + ' · ' + alvo.chave} />
            <LinhaLista titulo="Pagador" subtitulo={pagador} />
            <Text style={s.detalhe}>Identificador {id}</Text>
          </View>
          <Text style={s.forte}>
            {marca.name} · {modoDemo ? 'Demonstração' : 'Demonstração sem movimentação de saldo'}
          </Text>
          {erro && (
            <Text accessibilityRole="alert" style={s.erro}>
              Não foi possível compartilhar neste dispositivo.
            </Text>
          )}
          <BotaoPrimario titulo="Compartilhar" aoTocar={compartilhar} />
          <BotaoSecundario
            titulo="Fazer novo Pix"
            aoTocar={() => {
              fechar()
              escolher({ canal: 'Pix', nome: '', chave: '' })
            }}
          />
          <BotaoSecundario titulo="Voltar ao Pix" aoTocar={fechar} />
        </ScrollView>
      </SafeAreaView>
    </Modal>
  )
}
