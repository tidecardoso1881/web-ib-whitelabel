import { useState } from 'react'
import { Pressable, ScrollView, Text, View } from 'react-native'
import { BotaoPrimario, BottomSheet, marca, useTema } from '../ui'
import { useSessao } from '../sessao'
import { cliente } from '../servicos/bff'
import { Identificacao } from '../login/Identificacao'
import { Teclado } from '../login/Teclado'

const informacoes = {
  Token:
    'O token gera um código temporário para confirmar o acesso. A demonstração não gera códigos.',
  'QR Code':
    'Em um dispositivo habilitado, você pode ler o QR Code do internet banking para entrar. A câmera fica desativada nesta demonstração.',
}
type Tela = 'inicio' | 'senha' | 'outro' | 'primeiro' | 'recuperar' | keyof typeof informacoes

export default function Entrar() {
  const s = useTema()
  const { definir } = useSessao()
  const [tela, mostrar] = useState<Tela>('inicio')
  const [contato, abrir] = useState(false)
  const [ocupado, aguardar] = useState(false)
  async function entrar() {
    aguardar(true)
    try {
      definir(await cliente.entrar())
    } finally {
      aguardar(false)
    }
  }
  function link(titulo: string, acao: () => void, icone?: string) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={titulo}
        disabled={ocupado}
        onPress={acao}
        style={({ pressed }) => [s.toque, pressed && s.pressionado]}
      >
        {icone && <Text style={[s.icone, s.botao, s.secundario]}>{icone}</Text>}
        <Text style={s.forte}>{titulo}</Text>
      </Pressable>
    )
  }
  return (
    <ScrollView
      contentContainerStyle={[
        s.pagina,
        { paddingVertical: s.pagina.gap, paddingBottom: s.pagina.gap },
      ]}
      keyboardShouldPersistTaps="handled"
    >
      <View style={[s.toque, { minHeight: s.pagina.paddingBottom }]}>
        <Text style={[s.saldo, { color: s.titulo.color }]}>{marca.name}</Text>
      </View>
      <View style={s.grupo}>
        {tela === 'inicio' ? (
          <>
            <Text accessibilityRole="header" style={s.titulo}>
              Olá, Marina
            </Text>
            <Text style={s.detalhe}>Boas-vindas de volta à sua conta.</Text>
            <BotaoPrimario titulo="Entrar" aoTocar={() => mostrar('senha')} />
            {link('Entrar com outro usuário', () => mostrar('outro'))}
            {link('Primeiro acesso', () => mostrar('primeiro'))}
          </>
        ) : tela === 'senha' ? (
          <>
            <Text accessibilityRole="header" style={s.titulo}>
              Senha de acesso
            </Text>
            <Teclado entrar={entrar} ocupado={ocupado} />
            {link('Esqueci a senha', () => mostrar('recuperar'))}
          </>
        ) : tela === 'outro' || tela === 'primeiro' || tela === 'recuperar' ? (
          <Identificacao outro={tela === 'outro'} continuar={() => mostrar('senha')} />
        ) : (
          <>
            <Text accessibilityRole="header" style={s.titulo}>
              {tela}
            </Text>
            <Text style={s.texto}>{informacoes[tela]}</Text>
          </>
        )}
        {tela !== 'inicio' &&
          link('Voltar', () => mostrar(tela === 'recuperar' ? 'senha' : 'inicio'))}
      </View>
      <View style={{ flexGrow: 1 }} />
      {(tela === 'inicio' || tela === 'senha') && (
        <View style={[s.faixa, { justifyContent: 'center', gap: s.pagina.gap }]}>
          {link('Token', () => mostrar('Token'), '◇')}
          {link('QR Code', () => mostrar('QR Code'), '▦')}
        </View>
      )}
      {link('Fale conosco', () => abrir(true))}
      <BottomSheet titulo="Fale conosco" aberto={contato} aoFechar={() => abrir(false)}>
        <Text style={s.texto}>Central de atendimento fictícia</Text>
        <Text style={s.detalhe}>Telefone (11) 0000-0000</Text>
        <Text style={s.detalhe}>E-mail atendimento@example.com</Text>
      </BottomSheet>
    </ScrollView>
  )
}
