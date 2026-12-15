import { enfileirar, lerAprovacoes } from '@/demo/aprovacoes'
import { lerFavorecidos } from '@/demo/favorecidos'
import { registros, registrarLancamento } from '@/demo/lancamentosRegistros'
import { demoUser } from '@/demo/usuarios'
import { onlyDigits } from '@/lib/cpf'
import {
  BANCO_PROPRIO,
  consultarTitularSchema,
  confirmarTransferenciaSchema,
  resultadoTransferenciaSchema,
  titularSchema,
  type EntradaTransferencia,
  type ResultadoTransferencia,
  type TransferenciasServico,
} from '@ib/contratos/transferencias'
import { ErroServico, simularRede } from '../http'
import { executarSimulado, exigirConta } from './comum'
import { limitesSimulado } from './limites'

const dominio = 'transferencias'
const alcada = 50_000
const exemplo = {
  banco: BANCO_PROPRIO,
  agencia: '0001',
  conta: '87542-0',
  nome: 'Oficina Campo Azul',
  documento: '31483839000151',
  tipoConta: 'corrente' as const,
}

function titularNaConta(conta: string, agencia: string, numero: string) {
  const normalizar = (valor: string) => valor.trim().replace('-', '').toUpperCase()
  const corresponde = (item: { agencia: string; conta: string }) =>
    normalizar(item.agencia) === normalizar(agencia) &&
    normalizar(item.conta) === normalizar(numero)
  const propria = demoUser.contas.find(corresponde)
  if (propria?.id === conta) {
    throw new ErroServico('validacao', 'Escolha uma conta diferente da conta de origem.')
  }
  if (propria) {
    return {
      contaId: propria.id,
      destino: {
        banco: BANCO_PROPRIO,
        agencia: propria.agencia,
        conta: propria.conta,
        nome: propria.razaoSocial,
        documento: propria.cnpj,
        tipoConta: 'corrente' as const,
      },
    }
  }
  const salvo = lerFavorecidos(conta).find((f) => f.banco === BANCO_PROPRIO && corresponde(f))
  if (salvo) return { destino: salvo }
  if (corresponde(exemplo)) return { destino: exemplo }
  throw new ErroServico('nao-encontrado', 'Conta não encontrada. Confira a agência e a conta.')
}

function buscarResultado({ conta, id }: EntradaTransferencia): ResultadoTransferencia | undefined {
  const pendencia = lerAprovacoes(conta).find((item) => item.id === id)
  if (pendencia) return { tipo: 'aprovacao', id: pendencia.id }
  const lancamento = registros.ler(conta)?.find((item) => item.id === id)
  if (lancamento) return { tipo: 'registrada', lancamento }
}

export const transferenciasSimulado: TransferenciasServico = {
  consultarTitular: (entrada) =>
    executarSimulado(dominio, consultarTitularSchema, titularSchema, entrada, (pedido) => {
      exigirConta(pedido.conta)
      return titularNaConta(pedido.conta, pedido.agencia, pedido.numero)
    }),
  async confirmar(entrada) {
    const pedido = await executarSimulado(
      dominio,
      confirmarTransferenciaSchema,
      confirmarTransferenciaSchema,
      entrada,
      (dados) => dados,
    )
    const { conta, id, canal, valor, data, finalidade, agendada } = pedido
    const origem = exigirConta(conta)
    const existente = buscarResultado(pedido)
    if (existente) return existente

    let destino = pedido.destino
    let destinoContaId: string | undefined
    if (canal === 'TEF') {
      const titular = titularNaConta(conta, destino.agencia, destino.conta)
      destino = titular.destino
      destinoContaId = titular.contaId
      if (destinoContaId !== pedido.destinoContaId || agendada) {
        throw new ErroServico('validacao', 'Revise os dados da conta de destino.')
      }
    } else if (destino.banco === BANCO_PROPRIO || pedido.destinoContaId) {
      throw new ErroServico('validacao', 'Para transferir dentro do banco, escolha TEF.')
    }

    const limite = await limitesSimulado.verificar({
      conta,
      tipo: canal,
      pessoa: onlyDigits(destino.documento).length === 14 ? 'pj' : 'pf',
      valor,
    })

    return simularRede(
      () => {
        const repetido = buscarResultado(pedido)
        if (repetido) return repetido

        const lancamento = {
          data,
          canal,
          tipo: finalidade,
          contraparte: destino.nome,
          valor: -valor,
          origem: { modulo: dominio, id },
        }
        if (!limite.permitido || valor > alcada) {
          enfileirar(conta, {
            id,
            tipo: canal,
            descricao: finalidade,
            valor,
            lancamento,
            destinoContaId,
            agendada,
          })
          return resultadoTransferenciaSchema.parse({ tipo: 'aprovacao', id })
        }
        const status = agendada ? 'futuro' : 'efetivado'
        if (destinoContaId) {
          registrarLancamento(destinoContaId, {
            ...lancamento,
            id,
            contraparte: origem.razaoSocial,
            valor,
            status,
          })
        }
        const registrado = registrarLancamento(conta, { ...lancamento, id, status })
        return resultadoTransferenciaSchema.parse({ tipo: 'registrada', lancamento: registrado })
      },
      { servico: dominio },
    )
  },
}
