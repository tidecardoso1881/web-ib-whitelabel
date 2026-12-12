import type { z } from 'zod'
import { findAccount } from '@/demo/usuarios'
import { ErroServico, simularRede, type Armazenamento, type Pagina } from '../http'

export function executarSimulado<Entrada, Saida>(
  dominio: string,
  entrada: z.ZodType<Entrada>,
  saida: z.ZodType<Saida>,
  dados: unknown,
  executar: (entrada: Entrada) => Saida,
  armazenamento?: Armazenamento,
): Promise<Saida> {
  return simularRede(
    () => {
      const pedido = entrada.safeParse(dados)
      if (!pedido.success) {
        throw new ErroServico('validacao', 'Confira os dados informados.', pedido.error.issues)
      }
      const resposta = saida.safeParse(executar(pedido.data))
      if (!resposta.success) {
        throw new ErroServico(
          'indisponivel',
          'O serviço retornou dados inválidos.',
          resposta.error.issues,
        )
      }
      return resposta.data
    },
    { servico: dominio, armazenamento },
  )
}

export function exigirConta(conta: string) {
  const encontrada = findAccount(conta)
  if (!encontrada) throw new ErroServico('nao-encontrado', 'Conta não encontrada.')
  return encontrada
}

export function paginar<T>(
  itens: T[],
  { pagina = 1, tamanho = 20 }: { pagina?: number; tamanho?: number },
): Pagina<T> {
  const inicio = (pagina - 1) * tamanho
  return { itens: itens.slice(inicio, inicio + tamanho), total: itens.length, pagina, tamanho }
}
