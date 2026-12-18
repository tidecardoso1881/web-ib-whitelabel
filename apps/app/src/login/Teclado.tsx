import { useState } from 'react'
import { Text, View } from 'react-native'
import { BotaoPrimario, BotaoSecundario, useTema } from '../ui'
import { confere, senhaDemo, sortearPares } from './acesso'

interface TecladoProps {
  entrar: () => Promise<void>
  ocupado: boolean
}
export function Teclado({ entrar, ocupado }: TecladoProps) {
  const s = useTema()
  const [pares, sortear] = useState(sortearPares)
  const [toques, editar] = useState<string[]>([])
  const [erro, avisar] = useState('')
  const completo = toques.length === senhaDemo.length
  async function enviar() {
    if (!confere(toques)) {
      avisar('Senha incorreta. Tente novamente.')
    } else {
      try {
        await entrar()
        return
      } catch {
        avisar('Não foi possível entrar. Tente novamente.')
      }
    }
    editar([])
    sortear(sortearPares())
  }
  return (
    <View style={s.grupo}>
      {erro ? (
        <Text accessibilityRole="alert" style={s.erro}>
          {erro}
        </Text>
      ) : (
        <Text style={s.texto}>Digite sua senha pelo teclado virtual.</Text>
      )}
      <View
        style={[s.faixa, s.botao]}
        accessible
        accessibilityLiveRegion="polite"
        accessibilityLabel={toques.length + ' de 8 dígitos'}
      >
        {[...senhaDemo].map((_, i) => (
          <Text key={i} style={[s.titulo, s.flex, { textAlign: 'center' }]}>
            {i < toques.length ? '•' : '–'}
          </Text>
        ))}
      </View>
      {[pares.slice(0, 3), pares.slice(3)].map((linha, i) => (
        <View key={i} style={s.faixa}>
          {linha.map((par) => (
            <View key={par} style={s.flex}>
              <BotaoSecundario
                titulo={par.split('').join(' ou ')}
                desabilitado={completo}
                aoTocar={() => {
                  avisar('')
                  editar([...toques, par])
                }}
              />
            </View>
          ))}
          {i === 1 && (
            <View style={s.flex}>
              <BotaoSecundario
                titulo="Apagar"
                desabilitado={!toques.length || ocupado}
                aoTocar={() => editar(toques.slice(0, -1))}
              />
            </View>
          )}
        </View>
      ))}
      <BotaoPrimario
        titulo={ocupado ? 'Entrando…' : 'Entrar'}
        desabilitado={!completo}
        ocupado={ocupado}
        aoTocar={enviar}
      />
    </View>
  )
}
