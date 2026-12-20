import { useState } from 'react'
import { Text, View } from 'react-native'
import { useTema, Campo, BotaoPrimario } from '../ui'
import {
  mensagemIncorretos,
  senhaTokenCompletos,
  senhaTokenCorretos,
  somenteDigitos,
  tamanhoCodigo,
} from './regras'

interface ConfirmacaoSenhaTokenProps {
  aoConfirmar: () => void
  ocupado?: boolean
}
/** Senha eletrônica e token de 6 dígitos. Só chama `aoConfirmar` com os dois corretos. */
export function ConfirmacaoSenhaToken({ aoConfirmar, ocupado }: ConfirmacaoSenhaTokenProps) {
  const s = useTema()
  const [senha, digitarSenha] = useState('')
  const [token, digitarToken] = useState('')
  const [incorretos, recusar] = useState(false)
  function editar(definir: (valor: string) => void) {
    return (texto: string) => {
      definir(somenteDigitos(texto))
      recusar(false)
    }
  }
  function confirmar() {
    if (!senhaTokenCorretos(senha, token)) return recusar(true)
    aoConfirmar()
  }
  return (
    <View style={s.grupo}>
      <Text style={s.detalhe}>Digite a senha eletrônica e o token, com 6 dígitos cada.</Text>
      <Campo
        rotulo="Senha eletrônica (6 dígitos)"
        secureTextEntry
        keyboardType="number-pad"
        autoComplete="off"
        value={senha}
        maxLength={tamanhoCodigo}
        onChangeText={editar(digitarSenha)}
      />
      <Campo
        rotulo="Token (6 dígitos)"
        keyboardType="number-pad"
        autoComplete="off"
        value={token}
        maxLength={tamanhoCodigo}
        onChangeText={editar(digitarToken)}
      />
      {incorretos && (
        <Text accessibilityRole="alert" style={s.erro}>
          {mensagemIncorretos}
        </Text>
      )}
      <BotaoPrimario
        titulo="Confirmar"
        ocupado={ocupado}
        desabilitado={!senhaTokenCompletos(senha, token)}
        aoTocar={confirmar}
      />
    </View>
  )
}
