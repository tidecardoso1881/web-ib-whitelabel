import { Pressable, Text, View } from 'react-native'
import type { ContaBancaria } from '@ib/contratos/contas'
import { usuarioDemo } from '../servicos/resumos'
import { marca, useTema } from '../ui/tema'
import { valorMonetario } from '../ui/valor'
import { useEstilosInicio } from './estilos'
import { dadosDaConta, iniciais, plural } from './formatos'

interface CabecalhoInicioProps {
  conta: ContaBancaria
  avisos: number
  oculto: boolean
  compacto?: boolean
  aoAlternar: () => void
  aoTrocar?: () => void
  aoVerExtrato?: () => void
}

function Sino({ avisos }: { avisos: number }) {
  const e = useEstilosInicio()
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={
        avisos ? plural(avisos, 'aviso novo', 'avisos novos') : 'Nenhum aviso novo'
      }
      style={e.circulo}
    >
      <View style={e.cupula} />
      <View style={e.aba} />
      <View style={e.badalo} />
      {avisos > 0 && (
        <View style={e.selo}>
          <Text style={e.seloTexto}>{avisos}</Text>
        </View>
      )}
    </View>
  )
}

export function CabecalhoInicio({
  conta,
  avisos,
  oculto,
  compacto = false,
  aoAlternar,
  aoTrocar,
  aoVerExtrato,
}: CabecalhoInicioProps) {
  const s = useTema()
  const e = useEstilosInicio()
  const { razaoSocial, agencia, conta: numero, saldo } = conta
  const trocar = (
    <>
      <View style={s.flex}>
        <Text style={[s.texto, s.cabecalhoTexto]}>{razaoSocial}</Text>
        <Text style={e.dados}>{dadosDaConta(conta)}</Text>
      </View>
      <Text
        accessibilityElementsHidden
        importantForAccessibility="no"
        style={[s.icone, s.cabecalhoDestaque]}
      >
        ⇄
      </Text>
    </>
  )
  const olho = (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={oculto ? 'Mostrar valores' : 'Ocultar valores'}
      onPress={aoAlternar}
      style={s.toque}
    >
      <View style={[s.olho, s.cabecalhoOlho]}>
        <View style={[s.pupila, s.cabecalhoTraco]} />
      </View>
      {oculto && <View style={[s.risco, s.cabecalhoTraco]} />}
    </Pressable>
  )
  return (
    <View style={[s.cabecalho, s.cabecalhoConta, compacto && e.cabecalhoCompacto]}>
      <View style={[e.coluna, compacto && e.colunaCompacta]}>
        <View style={e.topo}>
          <Text style={[s.titulo, s.cabecalhoTexto]}>{marca.name}</Text>
          <View style={e.acoesTopo}>
            <Sino avisos={avisos} />
            <View
              accessible
              accessibilityRole="image"
              accessibilityLabel={usuarioDemo.nome}
              style={e.avatar}
            >
              <Text style={e.avatarTexto}>{iniciais(usuarioDemo.nome)}</Text>
            </View>
          </View>
        </View>
        {aoTrocar ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Trocar de conta, ${razaoSocial}, agência ${agencia}, conta ${numero}`}
            onPress={aoTrocar}
            style={s.faixa}
          >
            {trocar}
          </Pressable>
        ) : (
          <View style={s.faixa}>{trocar}</View>
        )}
        {compacto ? (
          <View style={e.linhaSaldo}>
            <Text style={[s.detalhe, s.cabecalhoDetalhe]}>Saldo disponível</Text>
            <Text style={e.saldoCompacto}>{valorMonetario(saldo, oculto)}</Text>
            {olho}
          </View>
        ) : (
          <View style={s.faixa}>
            <View>
              <Text style={[s.detalhe, s.cabecalhoDetalhe]}>Saldo disponível</Text>
              <View style={e.linhaSaldo}>
                <Text style={e.saldoGrande}>{valorMonetario(saldo, oculto)}</Text>
                {olho}
              </View>
            </View>
            {aoVerExtrato && (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Ver extrato"
                style={[s.toque, e.verExtrato]}
                onPress={aoVerExtrato}
              >
                <Text style={[s.detalhe, s.cabecalhoDetalhe]}>Ver extrato ›</Text>
              </Pressable>
            )}
          </View>
        )}
      </View>
    </View>
  )
}
