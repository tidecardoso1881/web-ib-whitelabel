import { excedeAlcada } from '@/demo/limites'
import {
  confirmarTransferenciaSchema,
  resultadoTransferenciaSchema,
  type TransferenciasServico,
} from '@ib/contratos/transferencias'
import { ErroServico } from '../http'
import { notificarMudanca } from '../simulado/assinaturas'
import { limitesSimulado } from '../simulado/limites'
import { transferenciasSimulado } from '../simulado/transferencias'
import { chamar } from './bff'
import { idCore, rotaConta } from './contas'

export const transferenciasApi: Partial<TransferenciasServico> = {
  async confirmar(entrada) {
    const simular = () => transferenciasSimulado.confirmar(entrada)
    if (entrada.canal !== 'TEF' || entrada.agendada || !entrada.destinoContaId) return simular()
    const pedido = confirmarTransferenciaSchema.safeParse(entrada)
    if (!pedido.success) throw new ErroServico('validacao', 'Confira os dados da transferência.')
    const { conta, valor } = pedido.data
    const limite = await limitesSimulado.verificar({ conta, tipo: 'TEF', pessoa: 'pj', valor })
    if (!limite.permitido || excedeAlcada(valor)) return simular()
    const resultado = await chamar(
      rotaConta(conta) + '/transferencias',
      resultadoTransferenciaSchema,
      simular,
      {
        ...pedido.data,
        conta: idCore(conta),
        destinoContaId: idCore(entrada.destinoContaId),
      },
    )
    if (resultado.tipo === 'registrada') notificarMudanca('lancamentos')
    return resultado
  },
}
