import { z } from 'zod'
import { notificacoesIniciais } from '@/demo/notificacoes'
import {
  limparNotificacoesSchema,
  listarNotificacoesSchema,
  marcarNotificacoesSchema,
  notificacaoSchema,
  notificacoesAlteradasSchema,
  paginaNotificacoesSchema,
  type Notificacao,
  type NotificacoesServico,
} from '@ib/contratos/notificacoes'
import { armazenamentoSimulado, type Armazenamento } from '../http'
import { notificarMudanca } from './assinaturas'
import { executarSimulado, paginar } from './comum'
import { exigirUsuario } from './usuario'

const dominio = 'notificacoes'
const estadoSchema = z.object({ v: z.literal(1), data: z.array(notificacaoSchema) })
const chave = (usuario: string) => `ib:${dominio}:${usuario}`

function lerNotificacoes(armazenamento: Armazenamento, usuario: string): Notificacao[] {
  exigirUsuario(usuario)
  const salvo = armazenamento.get(chave(usuario))
  if (salvo) {
    try {
      const estado = estadoSchema.safeParse(JSON.parse(salvo))
      if (estado.success) return estado.data.data
    } catch {
      // Um cadastro antigo ou corrompido volta aos dados iniciais.
    }
  }
  return [...notificacoesIniciais]
}

const contarNaoLidas = (itens: Notificacao[]) => itens.filter((item) => !item.lida).length

export function criarNotificacoesSimulado(adaptador?: Armazenamento): NotificacoesServico {
  const armazenamento = () => adaptador ?? armazenamentoSimulado()

  function alterar(
    usuario: string,
    atualizar: (itens: Notificacao[]) => { itens: Notificacao[]; alteradas: number },
  ) {
    const estado = armazenamento()
    const { itens, alteradas } = atualizar(lerNotificacoes(estado, usuario))
    if (alteradas > 0) {
      estado.set(chave(usuario), JSON.stringify({ v: 1, data: itens }))
      notificarMudanca(dominio)
    }
    return { alteradas, naoLidas: contarNaoLidas(itens) }
  }

  return {
    listar: (entrada) =>
      executarSimulado(
        dominio,
        listarNotificacoesSchema,
        paginaNotificacoesSchema,
        entrada,
        ({ usuario, tipo, naoLidas, pagina, tamanho }) => {
          const itens = lerNotificacoes(armazenamento(), usuario)
          const filtradas = itens.filter(
            (item) => (!tipo || item.tipo === tipo) && (!naoLidas || !item.lida),
          )
          return { ...paginar(filtradas, { pagina, tamanho }), naoLidas: contarNaoLidas(itens) }
        },
        adaptador,
      ),
    marcarLidas: (entrada) =>
      executarSimulado(
        dominio,
        marcarNotificacoesSchema,
        notificacoesAlteradasSchema,
        entrada,
        ({ usuario, ids }) =>
          alterar(usuario, (itens) => {
            const selecionadas = new Set(ids)
            let alteradas = 0
            const proximas = itens.map((item) => {
              if (item.lida || !selecionadas.has(item.id)) return item
              alteradas += 1
              return { ...item, lida: true }
            })
            return { itens: proximas, alteradas }
          }),
        adaptador,
      ),
    limpar: (entrada) =>
      executarSimulado(
        dominio,
        limparNotificacoesSchema,
        notificacoesAlteradasSchema,
        entrada,
        ({ usuario, ids }) =>
          alterar(usuario, (itens) => {
            const selecionadas = new Set(ids)
            const restantes = ids ? itens.filter((item) => !selecionadas.has(item.id)) : []
            return { itens: restantes, alteradas: itens.length - restantes.length }
          }),
        adaptador,
      ),
  }
}

export const notificacoesSimulado = criarNotificacoesSimulado()
