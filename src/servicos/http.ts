/// <reference types="vite/client" />

import { isPortalPreview } from '@/lib/portalPreview'

export type CodigoErroServico =
  'validacao' | 'nao-encontrado' | 'nao-autorizado' | 'limite' | 'indisponivel'

export class ErroServico extends Error {
  readonly codigo: CodigoErroServico
  readonly mensagem: string
  readonly detalhes?: unknown

  constructor(codigo: CodigoErroServico, mensagem: string, detalhes?: unknown) {
    super(mensagem, { cause: detalhes })
    this.name = 'ErroServico'
    this.codigo = codigo
    this.mensagem = mensagem
    this.detalhes = detalhes
  }
}

export interface Pagina<T> {
  itens: T[]
  total: number
  pagina: number
  tamanho: number
}

export interface Armazenamento {
  get(chave: string): string | null
  set(chave: string, valor: string | null): void
}

const memoria = new Map<string, string>()
const armazenamentoMemoria: Armazenamento = {
  get: (chave) => memoria.get(chave) ?? null,
  set(chave, valor) {
    if (valor === null) memoria.delete(chave)
    else memoria.set(chave, valor)
  },
}
let armazenamento = armazenamentoMemoria

export function configurarArmazenamentoSimulado(adaptador: Armazenamento) {
  armazenamento = adaptador
}

export function armazenamentoSimulado() {
  return armazenamento
}

function configuracaoServicos() {
  const ambiente = import.meta.env
  return {
    modo:
      !isPortalPreview && ambiente.VITE_SERVICOS === 'api'
        ? ('api' as const)
        : ('simulado' as const),
    baseUrl: ambiente.VITE_API_URL,
    teste: ambiente.MODE === 'test',
  }
}

export function modoServicos() {
  return configuracaoServicos().modo
}

export function normalizarErroServico(erro: unknown): ErroServico {
  return erro instanceof ErroServico
    ? erro
    : new ErroServico('indisponivel', 'O serviço está indisponível no momento.', erro)
}

interface OpcoesRede {
  servico?: string
  armazenamento?: Armazenamento
}

export async function simularRede<T>(fn: () => T, opcoes: OpcoesRede = {}): Promise<T> {
  const configuracao = configuracaoServicos()
  try {
    const estado = opcoes.armazenamento ?? armazenamentoSimulado()
    if (!configuracao.teste && estado.get('ib:servicos-atraso') !== '0') {
      await new Promise<void>((resolve) =>
        setTimeout(resolve, 150 + Math.floor(Math.random() * 251)),
      )
    }
    if (opcoes.servico && estado.get('ib:servicos-falha') === opcoes.servico) {
      throw new ErroServico('indisponivel', 'O serviço está indisponível no momento.')
    }
    return fn()
  } catch (erro) {
    throw normalizarErroServico(erro)
  }
}

export function escolherImplementacao<T extends object>(simulado: T): T {
  if (modoServicos() === 'simulado') return simulado
  return new Proxy(simulado, {
    get: () => async () => {
      throw new ErroServico('indisponivel', 'A API do banco ainda não está disponível.')
    },
  })
}
