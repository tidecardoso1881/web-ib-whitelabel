import { useState } from 'react'
import { Text, View } from 'react-native'
import { BotaoPrimario, Campo, useTema } from '../ui'
import { cpfDemo, erroCpf, erroSenha, mascararCpf, senhaDemo } from './acesso'

interface IdentificacaoProps {
  outro: boolean
  continuar: () => void
}
export function Identificacao({ outro, continuar }: IdentificacaoProps) {
  const s = useTema()
  const [cpf, digitar] = useState('')
  const [erro, avisar] = useState<string>()
  const [etapa, avancar] = useState<'cpf' | 'senha' | 'fim'>('cpf')
  const [senha, criar] = useState('')
  const [repetir, confirmar] = useState('')
  if (etapa === 'fim')
    return (
      <View style={s.grupo}>
        <Text accessibilityRole="header" style={s.titulo}>
          Simulação concluída
        </Text>
        <Text style={s.texto}>
          A senha criada foi descartada. Para entrar, use a senha da demonstração, {senhaDemo}.
        </Text>
        <BotaoPrimario titulo="Ir para o login" aoTocar={continuar} />
      </View>
    )
  if (etapa === 'senha')
    return (
      <View style={s.grupo}>
        <Text accessibilityRole="header" style={s.titulo}>
          Crie sua senha de acesso
        </Text>
        <Text style={s.detalhe}>
          Use 8 números diferentes, fora de sequência. Evite dados pessoais. A senha é fictícia e
          não será salva.
        </Text>
        <Campo
          rotulo="Nova senha"
          value={senha}
          secureTextEntry
          keyboardType="number-pad"
          maxLength={8}
          onChangeText={(v) => {
            criar(v)
            avisar(undefined)
          }}
        />
        <Campo
          rotulo="Repita a senha"
          value={repetir}
          secureTextEntry
          keyboardType="number-pad"
          maxLength={8}
          onChangeText={(v) => {
            confirmar(v)
            avisar(undefined)
          }}
        />
        {erro && (
          <Text accessibilityRole="alert" style={s.erro}>
            {erro}
          </Text>
        )}
        <BotaoPrimario
          titulo="Confirmar"
          aoTocar={() => {
            const mensagem = erroSenha(senha, repetir)
            if (mensagem) return avisar(mensagem)
            criar('')
            confirmar('')
            avancar('fim')
          }}
        />
      </View>
    )
  return (
    <View style={s.grupo}>
      <Text accessibilityRole="header" style={s.titulo}>
        {outro ? 'Entrar com outro usuário' : 'Confirme sua identidade'}
      </Text>
      <Text style={s.detalhe}>Use o CPF fictício de Marina Duarte, {cpfDemo}.</Text>
      <Campo
        rotulo="CPF"
        keyboardType="number-pad"
        value={cpf}
        maxLength={14}
        erro={erro}
        onChangeText={(v) => {
          digitar(mascararCpf(v))
          avisar(undefined)
        }}
      />
      <BotaoPrimario
        titulo="Continuar"
        aoTocar={() => {
          const mensagem = erroCpf(cpf)
          if (mensagem) return avisar(mensagem)
          if (outro) continuar()
          else avancar('senha')
        }}
      />
    </View>
  )
}
