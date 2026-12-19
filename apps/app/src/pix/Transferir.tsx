import { usePix } from './usePix'
import { useState } from 'react'
import { Text, View } from 'react-native'
import { Campo, CartaoAtalho, LinhaLista, useTema, BottomSheet } from '../ui'
import { Tela, Contas } from './AreaPix'
export function Busca({ painel = false }: { painel?: boolean }) {
  const { lista, escolher } = usePix()
  const [busca, editar] = useState('')
  const [tef, abrir] = useState(false)
  const s = useTema()
  const termo = busca.trim().toLowerCase()
  const filtrados = lista.filter((c) => (c.nome + ' ' + c.chave).toLowerCase().includes(termo))
  return (
    <>
      <Campo
        rotulo={painel ? 'Enviar Pix' : 'Buscar favorecido'}
        placeholder={painel ? 'Buscar favorecido' : 'Nome, conta ou chave Pix'}
        value={busca}
        onChangeText={editar}
        style={s.chip}
      />
      {!painel && (
        <>
          <Text style={s.texto}>Busque um favorecido ou escolha o tipo de transferência.</Text>
          <View style={[s.faixa, { flexWrap: 'wrap' }]}>
            <CartaoAtalho
              rotulo="Pix"
              icone="❖"
              aoTocar={() => escolher({ nome: '', chave: '', canal: 'Pix' })}
            />
            <CartaoAtalho rotulo="TEF" icone="⇄" aoTocar={() => abrir(true)} />
            <CartaoAtalho
              rotulo="TED"
              icone="▥"
              aoTocar={() => escolher({ nome: '', chave: '', canal: 'TED' })}
            />
          </View>
        </>
      )}
      {(!painel || termo !== '') && (
        <View style={s.grupo}>
          <Text style={s.titulo}>{termo ? 'Favorecidos' : 'Contatos recorrentes'}</Text>
          {!termo && (
            <Text style={[s.detalhe, s.resumo]}>Escolha um contato para transferir novamente.</Text>
          )}
          {filtrados.map((c) => (
            <LinhaLista
              key={c.chave}
              titulo={c.nome}
              subtitulo={c.canal}
              aoTocar={() => escolher(c)}
            />
          ))}
          {!filtrados.length && <Text style={s.detalhe}>Nenhum favorecido encontrado.</Text>}
        </View>
      )}
      <BottomSheet titulo="Transferir entre contas" aberto={tef} aoFechar={() => abrir(false)}>
        <Contas
          outras
          aoEscolher={(c) => {
            abrir(false)
            escolher({ canal: 'TEF', nome: c.razaoSocial, chave: c.conta })
          }}
        />
      </BottomSheet>
    </>
  )
}
export function Transferir() {
  return (
    <Tela>
      <Busca />
    </Tela>
  )
}
