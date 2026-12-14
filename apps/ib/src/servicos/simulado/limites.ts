import { z } from 'zod'
import { dadosDaConta } from '@/demo/conta'
import { ajustarLimite, cabeNoLimite, lerLimites } from '@/demo/limites'
import {
  ajustarLimiteSchema,
  configuracaoLimitesSchema,
  definirInicioNoturnoSchema,
  pedidoLimiteSchema,
  resultadoAumentoSchema,
  solicitarAumentoSchema,
  type ConfiguracaoLimites,
  limitePessoaSchema,
  limitesSchema,
  listarLimitesSchema,
  verificacaoLimiteSchema,
  verificarLimiteSchema,
  type LimitesServico,
} from '@ib/contratos/limites'
import { ErroServico, armazenamentoSimulado } from '../http'
import { notificarMudanca } from './assinaturas'
import { executarSimulado, exigirConta } from './comum'

const dominio = 'limites'
const TIPOS = ['Pix', 'TED', 'TEF', 'Pagamentos', 'Saque', 'Compras'] as const
const FATOR_MAXIMO_DO_PACOTE = 2

/** Só o que a pessoa mexeu na tela de Limites (o horário e os pedidos); os valores ficam em `ib:limites`. */
const estadoSchema = z.object({
  v: z.literal(1),
  data: z.object({
    inicioNoturno: z.number().int().min(19).max(22),
    pedidos: z.array(pedidoLimiteSchema),
  }),
})
type Estado = z.infer<typeof estadoSchema>['data']
const chave = (conta: string) => `ib:limites-config:${conta}`

function lerEstado(conta: string): Estado {
  const salvo = armazenamentoSimulado().get(chave(conta))
  if (salvo) {
    try {
      const estado = estadoSchema.safeParse(JSON.parse(salvo))
      if (estado.success) return estado.data.data
    } catch {
      // Um valor antigo ou corrompido volta aos dados de abertura.
    }
  }
  return { inicioNoturno: 19, pedidos: [] }
}

function gravarEstado(conta: string, estado: Estado) {
  armazenamentoSimulado().set(chave(conta), JSON.stringify({ v: 1, data: estado }))
  notificarMudanca(dominio)
}

/** O diurno vai das 6h até uma hora antes do início do noturno. */
const faixas = (inicio: number) => ({
  periodo: `6h às ${inicio - 1}h59`,
  horarios: [
    { rotulo: 'Diurno', faixa: `6h às ${inicio - 1}h59` },
    { rotulo: 'Noturno', faixa: `${inicio}h às 5h59` },
  ],
})

/** O máximo do pacote é o dobro do limite de abertura de cada tipo. */
function maximos(conta: string) {
  const conta_ = exigirConta(conta)
  const inicial = dadosDaConta(conta_).limites.tipos
  return Object.fromEntries(
    TIPOS.map((tipo) => [
      tipo,
      {
        pj: inicial[tipo].pj.total * FATOR_MAXIMO_DO_PACOTE,
        pf: inicial[tipo].pf.total * FATOR_MAXIMO_DO_PACOTE,
      },
    ]),
  ) as ConfiguracaoLimites['maximos']
}

const configuracaoDe = (conta: string): ConfiguracaoLimites => {
  const estado = lerEstado(conta)
  return {
    inicioNoturno: estado.inicioNoturno as ConfiguracaoLimites['inicioNoturno'],
    maximos: maximos(conta),
    pedidos: estado.pedidos,
  }
}

/** Faixa diurna (ex.: "6h às 20h59") com o início do noturno que a pessoa configurou na tela de Limites. */
export const periodoConfiguradoDosLimites = (conta: string) =>
  faixas(lerEstado(conta).inicioNoturno).periodo

export const limitesSimulado: LimitesServico = {
  listar: (entrada) =>
    executarSimulado(dominio, listarLimitesSchema, limitesSchema, entrada, ({ conta }) => {
      exigirConta(conta)
      const limites = lerLimites(conta)
      if (!limites) throw new ErroServico('indisponivel', 'Não foi possível consultar os limites.')
      return { ...limites, ...faixas(lerEstado(conta).inicioNoturno) }
    }),
  ajustar: (entrada) =>
    executarSimulado(
      dominio,
      ajustarLimiteSchema,
      limitePessoaSchema,
      entrada,
      ({ conta, tipo, total, pessoa }) => {
        exigirConta(conta)
        const limite = ajustarLimite(conta, tipo, total, pessoa)
        if (!limite) throw new ErroServico('indisponivel', 'Não foi possível ajustar o limite.')
        return limite
      },
    ),
  verificar: (entrada) =>
    executarSimulado(
      dominio,
      verificarLimiteSchema,
      verificacaoLimiteSchema,
      entrada,
      ({ conta, tipo, valor, pessoa }) => {
        exigirConta(conta)
        return { permitido: cabeNoLimite(conta, tipo, valor, pessoa) }
      },
    ),
  configuracao: (entrada) =>
    executarSimulado(
      dominio,
      listarLimitesSchema,
      configuracaoLimitesSchema,
      entrada,
      ({ conta }) => configuracaoDe(conta),
    ),
  definirInicioNoturno: (entrada) =>
    executarSimulado(
      dominio,
      definirInicioNoturnoSchema,
      configuracaoLimitesSchema,
      entrada,
      ({ conta, inicio }) => {
        exigirConta(conta)
        gravarEstado(conta, { ...lerEstado(conta), inicioNoturno: inicio })
        return configuracaoDe(conta)
      },
    ),
  solicitarAumento: (entrada) =>
    executarSimulado(
      dominio,
      solicitarAumentoSchema,
      resultadoAumentoSchema,
      entrada,
      ({ conta, tipo, pessoa, valor }) => {
        exigirConta(conta)
        const maximo = maximos(conta)[tipo][pessoa]
        const estado = lerEstado(conta)
        if (valor <= maximo) {
          const limite = ajustarLimite(conta, tipo, valor, pessoa)
          if (!limite) throw new ErroServico('indisponivel', 'Não foi possível ajustar o limite.')
          // Um pedido antigo do mesmo tipo some quando o limite é aplicado.
          gravarEstado(conta, {
            ...estado,
            pedidos: estado.pedidos.filter((p) => !(p.tipo === tipo && p.pessoa === pessoa)),
          })
          return { resultado: 'aplicado' as const, limite }
        }
        const pedido = {
          tipo,
          pessoa,
          valor,
          criadoEm: new Date().toISOString(),
          status: 'em-analise' as const,
        }
        gravarEstado(conta, {
          ...estado,
          pedidos: [
            pedido,
            ...estado.pedidos.filter((p) => !(p.tipo === tipo && p.pessoa === pessoa)),
          ],
        })
        const atual = lerLimites(conta)?.tipos[tipo][pessoa]
        if (!atual) throw new ErroServico('indisponivel', 'Não foi possível consultar os limites.')
        return { resultado: 'em-analise' as const, limite: atual, pedido }
      },
    ),
}
