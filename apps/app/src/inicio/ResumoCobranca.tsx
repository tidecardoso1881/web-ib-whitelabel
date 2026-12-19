import { Text, View } from 'react-native'
import type { LinhaCobranca, ResumoCobranca as Dados } from '../servicos/resumos'
import { ChipsPeriodo, type Periodo } from '../ui/ChipsPeriodo'
import { useTema } from '../ui/tema'
import { valorMonetario } from '../ui/valor'
import { useEstilosInicio } from './estilos'
import { plural } from './formatos'

interface ResumoCobrancaProps {
  dados: Dados
  periodo: Periodo
  oculto: boolean
  aoMudarPeriodo: (periodo: Periodo) => void
}

export function ResumoCobranca({ dados, periodo, oculto, aoMudarPeriodo }: ResumoCobrancaProps) {
  const s = useTema()
  const e = useEstilosInicio()
  const linha = (titulo: string, { boletos, valor }: LinhaCobranca) => (
    <View
      key={titulo}
      accessible
      accessibilityLabel={`${titulo}, ${plural(boletos, 'boleto', 'boletos')}, ${valorMonetario(valor, oculto)}`}
      style={e.linhaValor}
    >
      <View style={s.flex}>
        <Text style={s.forte}>{titulo}</Text>
        <Text style={s.texto}>{plural(boletos, 'boleto', 'boletos')}</Text>
      </View>
      <Text style={s.texto}>{valorMonetario(valor, oculto)}</Text>
    </View>
  )
  return (
    <View style={s.grupo}>
      <Text accessibilityRole="header" style={s.titulo}>
        Resumo de cobrança
      </Text>
      <ChipsPeriodo periodo={periodo} aoMudar={aoMudarPeriodo} />
      <View style={s.resumo}>
        {linha('Emitidas', dados.emitidas)}
        {linha('Vencidos', dados.vencidos)}
        {linha('Pagos', dados.pagos)}
        <View style={e.divisor} />
        {linha('Total a vencer', dados.aVencer)}
      </View>
    </View>
  )
}
