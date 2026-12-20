import { usePix } from './usePix'
import { router } from 'expo-router'
import { useState } from 'react'
import { Switch, Text, View } from 'react-native'
import { useTema, Campo, BotaoPrimario, LinhaLista } from '../ui'
import { Tela } from './AreaPix'
import { chavePix } from './regras'
export function PorChave() {
  const { destino, selecionar, salvar, marcar } = usePix()
  const [chave, editar] = useState(destino?.chave ?? '')
  const [nome, renomear] = useState(destino?.nome ?? '')
  const s = useTema()
  const validada = chavePix.safeParse(chave)
  return (
    <Tela>
      <Text style={s.titulo}>Transferência Pix</Text>
      <Campo
        rotulo="Chave Pix"
        placeholder="CPF/CNPJ, celular, e-mail ou aleatória"
        value={chave}
        onChangeText={editar}
        autoCapitalize="none"
        maxLength={100}
        erro={chave && !validada.success ? 'Informe uma chave Pix válida.' : undefined}
      />
      <Campo
        rotulo="Nome ou razão social (opcional)"
        value={nome}
        onChangeText={renomear}
        placeholder="Digite o nome ou razão social"
      />
      <View style={s.faixa}>
        <Text style={s.texto}>Salvar como favorecido</Text>
        <Switch accessibilityLabel="Salvar como favorecido" value={salvar} onValueChange={marcar} />
      </View>
      <BotaoPrimario
        titulo="Continuar"
        desabilitado={!validada.success}
        aoTocar={() => {
          if (validada.success) {
            selecionar({ nome: nome.trim() || 'Marina Duarte', chave: validada.data, canal: 'Pix' })
            router.push('/pix-valor')
          }
        }}
      />
      <View style={s.grupo}>
        <Text style={s.titulo}>Você também pode usar</Text>
        <LinhaLista titulo="Pix copia e cola" aoTocar={() => router.push('/pix-codigo')} />
        <LinhaLista titulo="Ler QR Code" aoTocar={() => router.push('/pix-codigo?qr=1')} />
        <LinhaLista
          titulo="Agência e conta"
          aoTocar={() => {
            selecionar({ nome: '', chave: '', canal: 'Pix' })
            marcar(false)
            router.push('/pix-valor')
          }}
        />
      </View>
    </Tela>
  )
}
